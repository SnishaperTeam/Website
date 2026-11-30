# Feature Specification: 安全审计修复（security-audit-fixes）

**Created**: 2026-11-30  
**Status**: Draft  
**Input**: User description: "全部修复"（针对已完成的白盒安全审计报告，逐项修复仓库内可修复的发现）

## Overview

对 `jetcpp.ccwu.cc` 站点（Cloudflare Pages + Functions + Workers，代码位于 `build/vue-app`、`workers/`、根级 `.github/`）完成安全审计的全部仓库内修复：清除泄露的客户端密钥、封堵未授权上传通道、登录/验证码接口限流 + Turnstile 服务端校验、密码哈希升级（PBKDF2 600k + 惰性重哈希）、会话凭证吊销机制、管理端凭证存储加固、安全响应头（CSP）+ XSS 净化、数据操作原子性与查询性能优化、缓存与代理加固。仓库外操作（密钥轮换、控制台配置、Supabase 应用迁移）整理为部署清单，不在代码范围内。

**已确认的决策**（用户选定）：
- PBKDF2：600k 固定迭代，加 kdf 版本字段，登录时惰性升级旧哈希。
- Dependabot：保持现状，本特性不改动任何 CI/workflow 配置。
- Turnstile：完整接入（前端组件 + 服务端 siteverify，未配置密钥时软放行）。
- XSS 净化：新增 `dompurify` 依赖。

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 泄露凭据清理与上传通道封堵 (Priority: P1)

从仓库中移除已泄露的 `sk_d43e...` 客户端密钥（`.env.development`、`.env.production`、`src/composables/useMedia.ts`），改为从环境注入；删除 `workers/supabase-proxy/worker.js` 中的 UPLOAD_RE 直传分支（该分支将 service role key 注入前端，导致未授权图片上传）。

**Why this priority**: 泄露密钥已进 git 历史，任何看到仓库的人可直接调用付费 API；上传分支可被匿名滥用。是全部发现中风险最高的两项。

**Independent Test**: 全仓库 `grep sk_d43e` 无结果；`useMedia.ts` 上传功能在新环境变量下正常；supabase-proxy worker 不再响应 upload 路径。

**Acceptance Scenarios**:

1. **Given** 跟踪文件 `.env.development`/`.env.production`，**When** 修复完成，**Then** 两文件不含任何 `sk_` 密钥，改用 `VITE_*` 环境变量占位。
2. **Given** supabase-proxy worker 收到 upload 请求，**When** 修复后，**Then** 该请求不被处理（无 service role key 泄露路径）。

---

### User Story 2 - 登录/验证码接口限流 + Turnstile 服务端校验 (Priority: P1)

新建共享内存限流模块（滑动窗口或固定窗口，per-IP），应用到 `/api/auth/login`（如 10 次/分钟）、`/api/admin/session`（如 10 次/分钟）、`/api/auth/otp/send`（如 5 次/分钟/IP，叠加既有 60s/邮箱冷却）；超限返回 429。前端登录表单加入 Turnstile 组件，`/api/auth/login` 服务端调用 Cloudflare siteverify 校验 token；`TURNSTILE_SECRET_KEY` 环境变量未配置或请求未携带 token 时软放行（不阻塞登录），配置后强制校验。

**Why this priority**: 登录爆破与 OTP 邮件轰炸是当前可直接利用的攻击面；Turnstile 当前是死代码，接入后形成人机校验闭环。

**Independent Test**: 本地 `wrangler pages dev` 下连续超量请求登录接口返回 429；配置假 `TURNSTILE_SECRET_KEY` 后携带无效 token 登录被拒。

**Acceptance Scenarios**:

1. **Given** 同一 IP 短时间多次登录失败，**When** 超过阈值，**Then** 返回 429 并带 Retry-After 提示。
2. **Given** 已配置 `TURNSTILE_SECRET_KEY`，**When** 登录请求无 token 或 token 校验失败，**Then** 返回 403。
3. **Given** 未配置 `TURNSTILE_SECRET_KEY`，**When** 登录请求无 token，**Then** 请求正常进入密码校验（软放行）。

---

### User Story 3 - 密码哈希升级与会话吊销 (Priority: P2)

PBKDF2 迭代从 100k 升至 600k（`functions/_shared/crypto.ts`），users 表新增 `kdf_iterations` 列；登录时校验存储的迭代数，旧哈希（100k 或 NULL）验证通过后用 600k 重新哈希落库（惰性升级）。users 表新增 `session_epoch` 列，web JWT 载荷加入 epoch 声明，`requireUser` 校验 epoch 一致；修改密码、重置密码时 epoch+1，使所有已签发 JWT 立即失效。Web JWT 有效期从 30 天缩短至 7 天。

**Why this priority**: 100k 迭代已低于 OWASP 基线；无吊销机制意味着泄露的 JWT 在 30 天内无法作废。

**Independent Test**: 旧密码用户登录成功且 `kdf_iterations` 被更新为 600000；修改密码后用旧 JWT 请求受保护接口返回 401。

**Acceptance Scenarios**:

1. **Given** 存量用户 `kdf_iterations` 为 NULL/100000，**When** 登录成功，**Then** 密码以 600000 迭代重新哈希存储，`kdf_iterations=600000`。
2. **Given** 已登录用户，**When** 修改/重置密码，**Then** 该用户旧 JWT 全部失效。
3. **Given** 新注册用户，**When** 注册完成，**Then** 密码以 600k 迭代哈希，JWT 含 epoch 声明且有效期 ≤ 7 天。

---

### User Story 4 - 管理端凭证存储加固 (Priority: P2)

`src/composables/useAdmin.ts` 中管理端 JWT 从 localStorage 改为 sessionStorage（关闭标签页即清除），管理端登录态不再跨浏览器会话持久化。

**Why this priority**: XSS 场景下 localStorage 中的管理端长效 JWT 是最高价值窃取目标；sessionStorage 显著缩小暴露窗口。

**Independent Test**: 管理员登录后凭证存于 sessionStorage；关闭标签页重开需重新登录；管理功能正常。

**Acceptance Scenarios**:

1. **Given** 管理员登录成功，**When** 查看 storage，**Then** JWT 位于 sessionStorage 而非 localStorage。
2. **Given** 管理员关闭标签页后重新打开站点，**When** 访问管理接口，**Then** 需重新登录。

---

### User Story 5 - 安全响应头与 XSS 净化 (Priority: P2)

`MarkdownRenderer` 的 v-html 输出经 DOMPurify 净化（剥离内联事件处理器）；移除 `SearchModal.vue` 中死代码 v-html；新增 `public/_headers`：CSP（script-src self + Turnstile、connect-src 限 `jetcpp.ccwu.cc`/`supabase.jetcpp.ccwu.cc`/`github.jetcpp.ccwu.cc` 等实际调用域，具体允许清单在计划阶段盘点后确定）、HSTS、X-Content-Type-Options、X-Frame-Options/FRAME-ANCESTORS、Referrer-Policy、Permissions-Policy。

**Why this priority**: 无任何安全响应头 + v-html 是纵深防御缺失；CSP 是 XSS 的最后一道防线。

**Independent Test**: 构建产物包含 `_headers`；部署后响应头逐项可见；Markdown 文章页正常渲染且内联 onclick 被剥离。

**Acceptance Scenarios**:

1. **Given** 站点任意页面响应，**When** 检查响应头，**Then** 含 CSP、HSTS、X-Content-Type-Options、X-Frame-Options、Referrer-Policy、Permissions-Policy。
2. **Given** 含 markdown 渲染的文章页，**When** 渲染完成，**Then** DOM 中无内联事件属性，内容展示正常。

---

### User Story 6 - 数据操作原子性与查询性能 (Priority: P3)

`user_data` PUT 改为单条 `INSERT ... ON CONFLICT DO UPDATE`（替换 DELETE+INSERT）；`functions/api/auth/account.ts` 删除账号与 `functions/api/admin/users/[id].ts` 管理端删号改用 D1 `batch()` 事务化（同时补齐删号时清理 `otp_codes`）；`requireUser` 从 2-3 次串行查询合并为单查询；`/api/admin/stats` 聚合为单查询；允许 OAuth-only 用户（`password_hash` 为空）删除自己的账号。

**Why this priority**: 非原子多语句在失败中途会留下孤儿数据；串行查询拖慢每次鉴权请求。不改变任何对外行为，纯加固。

**Independent Test**: 删号后无孤儿行（user_data、posts、otp_codes 等全部清除）；`requireUser` SQL 从 3 条降为 1 条；构建通过。

**Acceptance Scenarios**:

1. **Given** 用户更新同一 key 的 user_data，**When** 并发/中途失败，**Then** 不会出现该 key 数据丢失（单语句原子）。
2. **Given** OAuth-only 用户（无密码），**When** 请求删除账号，**Then** 删除成功（此前因密码校验分支被拒）。
3. **Given** 任意已登录请求，**When** 鉴权，**Then** 只产生 1 次用户查询。

---

### User Story 7 - 缓存策略与代理加固 (Priority: P3)

`GET /api/page-edits` 增加 Cache-Control 头（公共内容可短缓存）；`GET /api/posts/[slug]` 的 views 自增经共享限流模块按 IP+slug 限频，防脚本刷量；`workers/release-proxy` 增加 repo 白名单（仅 `SnishaperTeam/SniShaper`、`SnishaperTeam/snishaper-core`）；`/api/diag` 仅管理员可访问；`avatarUrl` 仅接受 https。

**Why this priority**: 防止页面数据接口被每次导航重复拉取、防刷量、防代理被第三方白嫖/滥用。

**Independent Test**: 白名单外 repo 请求被拒；非管理员访问 /api/diag 返回 403；http:// 头像 URL 被拒绝或替换。

**Acceptance Scenarios**:

1. **Given** release-proxy 收到非白名单 repo 的 `/api/latest` 请求，**When** 处理，**Then** 返回 403/404。
2. **Given** 同一 IP 短时间大量请求同一文章，**When** 超过限频阈值，**Then** views 不再自增，文章仍正常返回。
3. **Given** 普通用户，**When** 访问 `/api/diag`，**Then** 返回 403。

---

### Edge Cases

- `TURNSTILE_SECRET_KEY` 未配置：siteverify 整体跳过（软放行），不报错、不阻塞登录。
- 存量用户 `kdf_iterations` 为 NULL：视为旧 100k 哈希，走惰性升级路径。
- OAuth-only 用户（`password_hash` 为空）：登录不受 PBKDF2 变更影响；删除账号放行。
- D1 batch 中单条语句失败：整批回滚，不留孤儿数据。
- 限流为单 isolate 内存态（Cloudflare 多 isolate 下非全局精确），可被分布式请求部分绕过——接受该限制，作为纵深防御一层（WAF 全局限流列入部署清单）。
- CSP 允许清单遗漏第三方资源时：上线后个别资源被拦——计划阶段逐一盘点 `index.html`/源码中的外部域，宁可先宽后紧。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: 系统 MUST 从所有跟踪文件中移除 `sk_d43e...` 客户端密钥，`useMedia.ts` 改从 `VITE_APP_CLIENT_KEY` 环境变量读取。
- **FR-002**: supabase-proxy worker MUST NOT 再暴露注入 service role key 的上传分支。
- **FR-003**: 系统 MUST 对 `/api/auth/login`、`/api/admin/session`、`/api/auth/otp/send` 实施 per-IP 内存限流，超限返回 429。
- **FR-004**: 登录表单 MUST 渲染 Turnstile 组件；`/api/auth/login` MUST 在 `TURNSTILE_SECRET_KEY` 存在时服务端 siteverify 校验 token，不存在时软放行。
- **FR-005**: 密码哈希 MUST 使用 PBKDF2 600,000 迭代；users 表 MUST 新增 `kdf_iterations` 列，登录时惰性升级旧哈希。
- **FR-006**: 系统 MUST 支持会话吊销：users 表 `session_epoch` 列 + JWT epoch 声明，改密/重置密码时使旧 JWT 失效；web JWT 有效期 MUST ≤ 7 天。
- **FR-007**: 管理端 JWT MUST 存储于 sessionStorage。
- **FR-008**: `MarkdownRenderer` 输出 MUST 经 DOMPurify 净化；`SearchModal.vue` 死代码 v-html MUST 移除。
- **FR-009**: 站点 MUST 通过 `public/_headers` 下发 CSP、HSTS、X-Content-Type-Options、X-Frame-Options、Referrer-Policy、Permissions-Policy。
- **FR-010**: `user_data` PUT MUST 为单条原子 upsert；账号删除（自助+管理端）MUST 事务化并清理 `otp_codes`；OAuth-only 用户 MUST 可删除账号。
- **FR-011**: `requireUser` MUST 单查询完成鉴权与 epoch 校验。
- **FR-012**: `GET /api/page-edits` MUST 下发 Cache-Control；文章 views 自增 MUST 经 IP+slug 限频。
- **FR-013**: release-proxy MUST 仅服务白名单 repo；`/api/diag` MUST 仅管理员可访问；`avatarUrl` MUST 仅接受 https。
- **FR-014**: 仓库 MUST 包含 Supabase 迁移 SQL 文件（kdf_iterations、session_epoch、delete_user 函数等）及更新后的 `db/schema.sql`，供控制台手工应用。

### Key Entities *(include if feature involves data)*

- **users 表（变更）**: 新增 `kdf_iterations INTEGER NULL`（NULL=旧 100k）、`session_epoch INTEGER NOT NULL DEFAULT 0`。
- **限流器（新模块）**: per-IP（或 IP+键）内存窗口计数器，供 login/session/otp/views 复用。
- **`public/_headers`（新文件）**: 全站安全响应头 + CSP 允许域清单。
- **Supabase 迁移文件（新）**: 对应 users 表变更与删号函数的 DDL。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `bun run build` 在 `build/vue-app` 下成功通过，无类型/构建错误。
- **SC-002**: 全仓库（跟踪文件）`grep` 不到 `sk_d43e`、`sb_secret_`、`cfat_` 等明文密钥。
- **SC-003**: 审计报告"仓库内可修复"清单中每一项：已修复，或在部署清单中明确标注为控制台操作。
- **SC-004**: 限流接口超阈请求返回 429；未配 Turnstile 密钥时登录不受阻塞。
- **SC-005**: 存量用户无感登录（惰性重哈希透明完成），改密后旧凭证立即失效。

## Assumptions

- 仓库外操作不在代码范围，整理为部署清单：轮换 `sk_` 密钥并在 Cloudflare 配置新值、配置 `TURNSTILE_SECRET_KEY`、Supabase 控制台应用迁移、WAF 全局限流规则、（可选）Microsoft OAuth 邮箱验证风险继续接受。
- 限流采用单 isolate 内存态，不引入 KV/DO 等新计费组件；全局精确限流由 Cloudflare WAF 承担（部署清单项）。
- 不改动 `.github/` 下任何 workflow（含 dependabot，用户已确认保持现状）。
- git 历史中的密钥不做历史重写（需 force-push，风险大）；以"轮换密钥"替代，列入部署清单。
- 现有产品行为（匿名点赞/浏览量、PKCE OAuth 流程、页面路由结构）保持不变。
- CSP 允许域在计划阶段盘点 `index.html` 与源码中的全部外部资源后确定，暂以审计中已见的域为基础。

## Open Questions

（无——四项关键决策已由用户确认：PBKDF2 600k 固定 / Dependabot 保持现状 / Turnstile 完整接入 / 引入 dompurify。）
