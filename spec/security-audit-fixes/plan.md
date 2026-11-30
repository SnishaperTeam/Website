# Implementation Plan: security-audit-fixes（安全审计修复）

**Input**: Feature specification from `spec/security-audit-fixes/spec.md`

## Summary

对审计报告的全部仓库内发现逐项修复：凭据清理与上传通道封堵、三个敏感接口的内存限流 + Turnstile 前后端接入、PBKDF2 600k（带 kdf 版本惰性升级）、`session_epoch` 会话吊销（改密即全端失效，含设备凭证）、管理端凭证迁 sessionStorage、DOMPurify 净化 + `public/_headers` 全站安全头、删号/改密/upsert 原子化（Supabase 侧用 `delete_user` SECURITY DEFINER 函数，D1 侧用原生 batch）、requireUser/stats 查询收敛、缓存头与 release-proxy 白名单。全部改动落在现有文件与既有架构内，唯一新依赖为 `dompurify`；Supabase 迁移 SQL 与部署清单随代码交付，控制台操作不在代码范围。

## Technical Context

**Language/Version**: TypeScript（前端 Vue 3.5 + Vite 8；后端 Cloudflare Pages Functions，Workers 原生 JS）；bun 1.4.5 作为包管理与脚本运行时  
**Primary Dependencies**: vue、vue-router、markdown-it、@iconify/vue（运行时从 api.iconify.design 拉取图标数据——CSP 必须放行）；新增 `dompurify`（3.x 自带类型）  
**State Management**: N/A（Vue 组合式 API，沿用现状）  
**Storage**: Supabase Postgres（主，经 `exec_sql` RPC）、Cloudflare D1（回退：`env.DB` binding 或 D1 REST）；表结构在 Supabase 侧维护，`db/schema.sql` 仅覆盖 D1 回退所需子集  
**Testing**: 无既有测试框架；验证方式为 `bun run build`（含 vitepress × 2、vite build、deploy 脚本拷贝）+ 部署清单中的人工核验项  
**Target Platform**: Cloudflare Pages（项目 jetcpppages）+ 两个独立 Worker（supabase-proxy、release-proxy/github.jetcpp.ccwu.cc）  
**Project Type**: web（静态前端 + Pages Functions API）  
**Performance Goals**: requireUser 对 web 请求保持 1 次 DB 查询；stats 从 6 次串行查询收敛为 1 次  
**Constraints**: Workers 免费档 CPU 限制（PBKDF2 600k 用原生 crypto.subtle，登录为低频操作可接受）；限流为单 isolate 内存态（非全局精确，WAF 全局限流列入部署清单）  
**Scale/Scope**: 改动约 25 个文件；7 个用户故事；0 个新页面/路由

## Project Structure

### Documentation (this feature)

```text
spec/security-audit-fixes/
├── spec.md               # 需求规格
├── plan.md               # 本文件
└── tasks.md              # 任务清单（Phase 3 生成）
```

### Source Code (repository root = D:\WEB\dongzheyu.github.io)

```text
build/vue-app/
├── .env.development            # [改] 移除 VITE_APP_CLIENT_KEY，新增 VITE_TURNSTILE_SITE_KEY 占位
├── .env.production             # [改] 同上
├── package.json / bun.lock     # [改] 新增 dompurify
├── db/schema.sql               # [改] users 增 kdf_iterations / session_epoch 列
├── supabase/migrations/        # [新] Postgres 迁移：users 两列 + delete_user 函数
├── public/_headers             # [新] 全站安全响应头 + CSP
├── workers/release-proxy.js    # [改] repo 白名单；/api/diag 门禁（见 Research）
├── workers/supabase-proxy/worker.js  # [改] 删除 UPLOAD_RE 上传分支
├── functions/_shared/
│   ├── crypto.ts               # [改] hashPassword 带 iterations；signJwt 带 ttl/epoch
│   ├── auth.ts                 # [改] requireUser 校验 session_epoch
│   ├── adminAuth.ts            # [改] resolveAdmin 校验 epoch；verifyAdminCredentials 惰性重哈希
│   ├── rateLimit.ts            # [新] per-IP 固定窗口限流模块
│   ├── types.ts                # [改] UserRow/Env 扩展；D1Database 增可选 batch
│   └── userDelete.ts           # [新] 跨后端原子删号助手（supabase 函数 / D1 batch / 串行回退）
├── functions/api/auth/
│   ├── login.ts                # [改] 限流 + Turnstile siteverify + 惰性重哈希 + epoch 签发
│   ├── register.ts             # [改] 写入 kdf_iterations/session_epoch 默认
│   ├── change-password.ts      # [改] 600k 重哈希 + epoch+1 + 新 epoch JWT
│   ├── reset-password.ts       # [改] 600k + epoch+1
│   ├── account.ts              # [改] OAuth-only 放行 + 原子删号（含 otp_codes）
│   └── otp/send.ts             # [改] 入口限流
├── functions/api/admin/
│   ├── session.ts              # [改] POST 限流；epoch 签发
│   ├── stats.ts                # [改] 单查询聚合
│   └── users/[id].ts           # [改] 原子删号
├── functions/api/data/[key].ts # [改] PUT 单语句 upsert
├── functions/api/page-edits/index.ts  # [改] GET Cache-Control
├── functions/api/posts/[slug].ts      # [改] views 自增限频
├── functions/api/auth/me.ts    # [改] avatarUrl 仅 https
└── src/
    ├── composables/useAdmin.ts     # [改] admin token → sessionStorage
    ├── composables/useMedia.ts     # [改] 移除 APP_CLIENT_KEY 与 ?k= 参数
    ├── composables/useAuth.ts      # [改] signIn 携带 turnstileToken
    ├── components/AuthForm.vue     # [改] 登录模式渲染 Turnstile 组件
    ├── components/MarkdownRenderer.vue  # [改] DOMPurify + data-* 替代内联 onclick + 事件委托
    └── components/SearchModal.vue  # [改] 删除死代码 v-html 行
```

**Structure Decision**: 完全沿用现有架构（Vue 组合式 + Pages Functions 扁平 `_shared`/`api` 分层 + 独立 workers）。不引入 MVVM/目录重构；仅新增 3 个服务端共享模块（rateLimit、userDelete、`public/_headers`）与 1 个迁移目录，均为现有分层约定内的自然扩展。

## Complexity Tracking

（无宪法级违例。新增 dompurify 为用户已确认决策；其余无新依赖、无新抽象层。）

## Research & Decisions

### D1: 数据库多后端下的删号原子性

- **Decision**: 三层策略——(a) Supabase 后端（生产主路径）：迁移中创建 Postgres `delete_user(p_user_id text)` SECURITY DEFINER 函数，删除 users 及全部关联表（含 `otp_codes` 按 email 清理），函数体单次调用即单事务原子；account.ts 与 admin 删号改调 `SELECT delete_user(?)`。(b) `env.DB`（原生 D1 binding）：在 `types.ts` 的 D1Database 接口加可选 `batch?(statements)`，D1 原生 batch 即事务。(c) D1 REST 回退：串行执行（仅本地/应急场景，注释标注非原子限制）。
- **Rationale**: 生产数据在 Supabase，`exec_sql` RPC 每次一条语句、无事务语法可用，数据库端函数是唯一可靠原子化途径；D1 原生 batch 免费提供事务语义。
- **Alternatives considered**: 多语句拼 `BEGIN/COMMIT` 走 exec_sql（多语句+绑定参数行为未定义，弃）；接受非原子现状（spec FR-010 明确要求原子，弃）。

### D2: Turnstile 接入形态（软门禁）

- **Decision**: 前端：`.env` 新增 `VITE_TURNSTILE_SITE_KEY`（公开站点密钥）；`AuthForm.vue` 登录模式挂载 widget 容器，站点密钥存在时经 `window.turnstile.render` 显式渲染并取 token，`useAuth.signIn` 第三参透传 `turnstileToken`；密钥未配置则不渲染、不携带。后端：`login.ts` 在 `env.TURNSTILE_SECRET_KEY` 存在时校验 token（Cloudflare siteverify REST，form-encoded，附 remoteip），缺失/校验失败返回 403；密钥未配置时跳过校验（软放行）。
- **Rationale**: 用户已选定完整接入；软门禁保证密钥未配置时登录不被阻塞，密钥轮换/配置可后置于控制台（部署清单）。
- **Alternatives considered**: 硬门禁（未配密钥即拒绝所有登录——部署窗口期站点不可用，弃）；仅删死脚本（用户已否决）。

### D3: session_epoch 语义与兼容

- **Decision**: users 新增 `session_epoch INTEGER NOT NULL DEFAULT 0`；web/管理端 JWT 载荷加 `epoch` 声明；设备 JWT（jti）签发时也写入当时的 epoch。`requireUser`/`resolveAdmin` 在既有单次用户查询里一并取 `session_epoch` 并比对：token 带 epoch 则必须相等；token 不带 epoch（部署前签发的存量 token）仅当 `session_epoch = 0` 时放行。改密/重置密码时 `session_epoch + 1` → 所有旧 web/管理/设备凭证即刻失效。
- **Rationale**: 单查询内完成校验（不加查询次数）；`默认 0 = 存量 token 无感` 避免部署即全员登出；改密吊销设备凭证符合安全预期。
- **Alternatives considered**: jti 黑名单表（每 token 一行，写入/清理成本高，弃）；只吊销 web 不吊销设备（改密后旧设备仍可用是安全缺口，弃）。

### D4: JWT 有效期分层

- **Decision**: `signJwt` 增加 `ttlSeconds` 与 `epoch` 可选项；web 登录/管理端/改密重签 = 7 天；设备凭证（devices/token.ts）显式传 30 天（产品承诺的桌面端长登录不变）。
- **Rationale**: spec FR-006 要求 web ≤ 7 天；设备凭证有独立吊销机制（jti 指向 devices 行），保留 30 天不违背审计发现。
- **Alternatives considered**: 全部 7 天（破坏桌面端产品行为，弃）。

### D5: requireUser 查询次数

- **Decision**: 保持现有结构：verifyJwt（无 DB）→ 仅设备 token（jti）多一次 devices 查询 → 单次 `SELECT *`（含 session_epoch）完成存在/封禁/epoch 校验。web 请求全程 1 次查询。
- **Rationale**: 审计所指 2-3 次串行往返集中在设备路径与旧实现；epoch 校验融入既有查询不加次数，已是最优。
- **Alternatives considered**: 合并 devices+users 为 JOIN（设备路径省 1 次，但复杂化主路径，收益低，暂不做）。

### D6: useMedia 客户端密钥可直接删除而非仅环境化

- **Decision**: 研读 supabase-proxy 后确认：`publicRead`（GET `/storage/v1/object/public/...`）本就不校验 key，`?k=` 参数纯属冗余；前端上传走 `/api/uploads`（Pages Function 持 SUPABASE_SECRET_KEY 服务端直传），worker 的 UPLOAD_RE 分支是无调用方的遗留。因此前端直接删除 `APP_CLIENT_KEY` 与 `?k=` 拼接、worker 删除整个上传特殊分支；轮换后的 APP_CLIENT_KEY 仅留存于 worker 环境变量（供未来非公开读写门禁），不再进任何仓库文件。
- **Rationale**: 比"改为环境注入"更彻底——构建产物不再含密钥，`.env` 文件不再需要该变量。
- **Alternatives considered**: 保留 `?k=` 并从环境注入密钥（密钥仍进浏览器，审计原始风险仍在，弃）。

### D7: release-proxy `/api/diag` 处置

- **Decision**: 直接移除 `/api/diag` 端点（前端与 Worker 间无任何调用方，属纯调试遗留），同时加 repo 白名单。部署清单中注明：如需临时诊断可本地 `wrangler dev`。
- **Rationale**: 死端点删除比门禁更安全（零暴露面）且零配置负担；spec FR-013 的意图是"diag 不可被公众访问"，删除后该 URL 返回 404，满足安全意图（比 403 更强）。此为对 FR-013 字面（"仅管理员可访问"）的设计细化，安全等价或更强。
- **Alternatives considered**: 保留端点 + `DIAG_TOKEN` 环境变量门禁（新增 worker 配置项、密钥管理负担，仅服务一个无人调用的调试端点，弃）。

### D8: CSP 允许域盘点（基于源码实证）

- **Decision**: `script-src 'self' https://challenges.cloudflare.com`（index.html 已加载的 Turnstile 脚本，vite 产物全为外链模块、无内联脚本）；`connect-src 'self' https://api.iconify.design https://github.jetcpp.ccwu.cc https://challenges.cloudflare.com`（@iconify/vue 运行时拉图标数据——源码无 @iconify-json 离线导入、vite 无 iconify 插件，实证为运行时拉取；release-proxy 数据接口；siteverify 由服务端发起不受浏览器 CSP 约束，challenges 域为 Turnstile 脚本运行时）；`img-src 'self' data: https:`（OAuth 供应商头像与 supabase 公开读均为任意 https 域）；`style-src 'self' 'unsafe-inline'`（Vue 模板内联 style 绑定大量存在，第一步 CSP 不阻塞样式）；`frame-src https://challenges.cloudflare.com`（Turnstile iframe）；其余 `object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'` + HSTS/nosniff/X-Frame-Options: DENY/Referrer-Policy/Permissions-Policy。
- **Rationale**: 每个域均有源码调用点佐证，宁缺勿滥；样式内联先放行、脚本内联零容忍（与 DOMPurify/事件委托改造配套）。
- **Alternatives considered**: `style-src` 不带 unsafe-inline（需清理全站内联 style 绑定，改动面失控，第二阶段再说）；img-src 收紧到已知域（OAuth 头像域不可枚举，弃）。

### D9: MarkdownRenderer 复制按钮的 CSP 兼容改造

- **Decision**: fence 渲染器输出的复制按钮从内联 `onclick="copyCode(...)"` 改为 `data-copy-target="{codeId}"` 数据属性；删除 `window.copyCode` 全局函数；组件根节点（加 ref）上挂 click 事件委托，命中 `.code-copy-btn` 时读取 data 属性完成复制与"已复制"状态切换。`renderedHtml` 输出统一过 `DOMPurify.sanitize`（默认配置即剥离内联事件与脚本）。
- **Rationale**: 数据属性 + 事件委托是 v-html 场景下 CSP 安全且响应式安全的标准做法；DOMPurify 兜底其余注入面（html_inline 任务清单 checkbox、链接等）。
- **Alternatives considered**: DOMPurify 允许 onclick 保留（绕回 unsafe-inline，弃）；每次渲染后 querySelector 重绑（响应式更新时机难追，弃）。

### D10: SearchModal 死代码确认

- **Decision**: 实证：搜索结果构造链（searchStatic/searchEntries）从不设置 `matchInContent`/`snippet` 字段，`v-if="result.matchInContent"` 恒为假 → 第 56 行 v-html 永不渲染。直接删除该行及其配套死 CSS（.result-snippet / mark 规则）。
- **Rationale**: 死代码删除是唯一正确处置；净化一个永不执行的分支毫无意义。
- **Alternatives considered**: 留着并套 DOMPurify（为死代码加运行时开销，弃）。

### D11: 限流模块设计

- **Decision**: `functions/_shared/rateLimit.ts`：per-IP 固定窗口计数（Map + 窗口起点，惰性过期清理），导出 `checkRate(key, limit, windowMs): boolean` 与 429 响应构造；IP 取 `cf-connecting-ip` 头，缺失归入 `unknown` 桶。接入点与阈值：`/api/auth/login` 10 次/分/IP；`/api/admin/session` POST 10 次/分/IP；`/api/auth/otp/send` 5 次/分/IP（与既有 60s/邮箱冷却叠加）；`posts/[slug]` views 自增 30 次/时/IP+slug（超限仍返回文章，仅跳过自增）。
- **Rationale**: 固定窗口内存 O(active keys)，实现最小；阈值取"正常用户不可达、脚本可达"的量级；views 限频不改变正常浏览行为。
- **Alternatives considered**: 滑动窗口（精度收益小于复杂度，弃）；KV/DO 全局限流（新计费组件，用户已在 spec 假设中排除）。

### D12: 验证命令

- **Decision**: `bun run build`（build/vue-app 下；串行 vitepress × 2 → vite build → deploy 拷贝），加 `bun install` 前置（dompurify）。产物含 `_headers` 即视为 CSP 交付。无单元测试框架，不为本次修复引入（改动多为声明式配置与 SQL，构建+类型检查覆盖面已足）。
- **Rationale**: 仓库既有验证路径，不新增测试栈（用户未要求）。
- **Alternatives considered**: 引入 vitest（超出审计修复范围，弃）。

## Data Model

### users 表（两侧同步变更）

| 列 | 类型 | 说明 |
|----|------|------|
| kdf_iterations | INTEGER NULL | NULL 视为旧 100k 哈希；登录惰性升级后写 600000 |
| session_epoch | INTEGER NOT NULL DEFAULT 0 | 改密/重置密码 +1；JWT epoch 声明与之比对 |

迁移载体：
- **Supabase（Postgres）**: `supabase/migrations/` 新增迁移文件——users 两列 ALTER + `delete_user(p_user_id text)` SECURITY DEFINER 函数（删除顺序：comments（含作者文章下评论子查询）、user_posts、user_favorites、user_test_history、oauth_accounts、devices、device_login_codes、user_data、otp_codes（按 email）、users）。
- **D1 回退**: `db/schema.sql` users DDL 补两列（`banned` 旁），幂等 ALTER 语句随迁移文件附注。

### 限流键空间（内存，非持久化）

- `login:{ip}`、`adminlogin:{ip}`、`otp:{ip}`、`views:{ip}:{slug}`——见 D11 阈值。

### JWT 载荷（HS256 不变）

- 新增可选声明 `epoch?: number`；web/管理端 `exp ≤ 7d`；设备端 30d 不变（见 D4）。

## Contracts & Interfaces

### `functions/_shared/rateLimit.ts`（新）

- `checkRate(key: string, limit: number, windowMs: number): boolean` —— 窗口内未超限记数并返回 true，否则 false。
- `rateLimited(retryAfterSec: number): Response` —— 429 JSON（含 Retry-After 头）。

### `functions/_shared/userDelete.ts`（新）

- `deleteUserCascade(db, env, userId, email): Promise<void>` —— 按 D1 三层策略路由；调用方仅 account.ts 与 admin/users/[id].ts。

### `functions/_shared/crypto.ts`（改）

- `hashPassword(password, saltHex, iterations = 600000)` —— 迭代数参数化。
- `signJwt(payload, secret, opts?: { ttlSeconds?: number; epoch?: number })` —— 默认 TTL 7 天；devices/token.ts 显式传 30d。

### 环境变量（新增）

| 变量 | 侧 | 说明 |
|------|-----|------|
| VITE_TURNSTILE_SITE_KEY | 前端构建 | Turnstile 站点密钥（公开）；空=不渲染组件 |
| TURNSTILE_SECRET_KEY | Pages Functions | siteverify 密钥；未配置=软放行 |

### HTTP 契约变更

- `POST /api/auth/login`：body 可含 `turnstileToken`；新增 429（限流）/403（Turnstile 校验失败）响应。
- `POST /api/admin/session`、`POST /api/auth/otp/send`：新增 429。
- `GET /api/page-edits?path=`：响应头新增 `Cache-Control: public, max-age=60`。
- `DELETE /api/auth/account`：`password_hash` 为空的 OAuth-only 用户免密确认（body.password 可空）。
- `PATCH /api/auth/me`：`avatarUrl` 仅接受 `https://`（原 http(s) 均收）。
- release-proxy：`/api/latest|releases|repo?repo=` 仅接受白名单 repo（403 拒绝）；`/api/diag` 端点移除（404）。
- supabase-proxy：`/storage/v1/object/website-media/...` POST 上传特殊分支移除（该路径回归统一 key 门禁 + 上游鉴权）。

### 部署清单（仓库外，交付于 tasks.md 收尾文档）

轮换 `sk_d43e...`（Worker 环境变量 + 视需要 Supabase 侧）、Supabase 控制台应用迁移、Pages 配置 `TURNSTILE_SECRET_KEY`、Worker 配置 Turnstile 密钥对、Cloudflare WAF 全局登录限流规则、`VITE_TURNSTILE_SITE_KEY` 生产值、Microsoft OAuth 邮箱验证风险继续接受。
