# Tasks: security-audit-fixes（安全审计修复）

**Input**: Design documents from `spec/security-audit-fixes/`  
**Prerequisites**: plan.md（已批准，12 项决策 D1-D12）、spec.md（7 个用户故事 US1-US7）  
**Tests**: 本特性未要求测试框架；验证以构建 + 产物检查为准（Verification 阶段）。  
**Organization**: 任务按用户故事分组，可独立实现与验证。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 可并行（不同文件、无未完成依赖）
- **[Story]**: 所属用户故事
- 所有路径相对仓库根 `D:\WEB\dongzheyu.github.io`（除特别标注外，主要代码位于 `build/vue-app/`）

## Path Conventions

- 仓库根：`D:\WEB\dongzheyu.github.io`（git 根）
- 前端/Functions/Workers 代码：`build/vue-app/`（含 `src/`、`functions/`、`workers/`、`public/`、`db/`、`supabase/`、`.env.*`）
- Spec 工件：`spec/security-audit-fixes/`
- 任务描述中的相对路径均相对仓库根；标注 `build/vue-app/` 前缀的路径相对仓库根解析
- 本项目无 `tests/` 目录；验证走 Phase 11

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: 依赖准备

- [x] T001 在 build/vue-app 下执行 `bun add dompurify` 更新 package.json 与 bun.lock（dompurify 3.x 自带类型，无需 @types）

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: 全部用户故事依赖的共享模块与数据模型变更

**⚠️ CRITICAL**: 本阶段完成前不得开始任何用户故事

- [x] T002 扩展 build/vue-app/functions/_shared/types.ts：UserRow 增 `kdf_iterations`（number | null）与 `session_epoch`（number）；Env 增可选 `TURNSTILE_SECRET_KEY`；D1Database 接口增可选 `batch?(statements)` 方法（供原生 D1 事务使用）
- [x] T003 修改 build/vue-app/functions/_shared/crypto.ts：hashPassword 增第三参 `iterations`（默认 600000）；signJwt 增可选选项参 `{ ttlSeconds?, epoch? }`——默认 TTL 7 天，epoch 写入 JWT 载荷（依据 plan.md D4）
- [x] T004 [P] 新建 build/vue-app/functions/_shared/rateLimit.ts：per-IP 固定窗口限流模块，导出 `checkRate(key, limit, windowMs)` 与 429 响应构造（含 Retry-After 头），IP 取 `cf-connecting-ip`（依据 plan.md D11）
- [x] T005 [P] 新建 build/vue-app/functions/_shared/userDelete.ts：跨后端原子删号助手 `deleteUserCascade(db, env, userId, email)`——Supabase 后端调用 `delete_user(?)` 数据库函数、原生 D1 走 batch、D1 REST 回退串行执行并注释标注非原子限制（依据 plan.md D1）
- [x] T006 [P] 数据模型迁移：新建 build/vue-app/supabase/migrations/ 目录及迁移 SQL 文件（users 表 ALTER 增加 kdf_iterations INTEGER NULL 与 session_epoch INTEGER NOT NULL DEFAULT 0；创建 `delete_user(p_user_id text)` SECURITY DEFINER 函数，删除顺序覆盖 comments（含作者文章子查询）、user_posts、user_favorites、user_test_history、oauth_accounts、devices、device_login_codes、user_data、otp_codes（按 email）、users）；同步更新 build/vue-app/db/schema.sql 的 users 表 DDL 补两列（依据 plan.md D3/D1）

**Checkpoint**: 基础模块与迁移文件就绪，各用户故事可开始

---

## Phase 3: User Story 1 - 泄露凭据清理与上传通道封堵 (Priority: P1) 🎯 MVP

**Goal**: 仓库内不再存在泄露的客户端密钥，worker 不再暴露 service key 上传通道

**Independent Test**: 全仓库 grep 无 `sk_d43e`；前端图片上传（/api/uploads）路径不受影响；supabase-proxy 对上传路径无特殊处理

- [x] T007 [P] [US1] 修改 build/vue-app/src/composables/useMedia.ts：删除 APP_CLIENT_KEY 常量与上传结果 URL 上的 `?k=` 参数拼接（supabase-proxy 公开读本就不校验 key，参数冗余——依据 plan.md D6）
- [x] T008 [P] [US1] 修改 build/vue-app/.env.development 与 .env.production：移除 VITE_APP_CLIENT_KEY 行；新增 VITE_TURNSTILE_SITE_KEY 空占位与用途注释（供 US2 前端组件读取）
- [x] T009 [P] [US1] 修改 build/vue-app/workers/supabase-proxy/worker.js：删除 UPLOAD_RE 常量与 POST 上传特殊分支（第 2 行与第 53-65 行的 service key 注入逻辑），使该路径回归统一 key 门禁 + 上游自身鉴权

**Checkpoint**: US1 完成，可独立验证（grep + 代码走查）

---

## Phase 4: User Story 2 - 登录/验证码接口限流 + Turnstile 服务端校验 (Priority: P1)

**Goal**: 三个敏感接口具备 per-IP 限流；登录表单具备 Turnstile 人机校验（软门禁）

**Independent Test**: 超阈值请求返回 429；未配置 TURNSTILE_SECRET_KEY 时登录不受阻塞；配置后无效 token 返回 403

- [x] T010 [P] [US2] 修改 build/vue-app/functions/api/auth/otp/send.ts：POST 入口接入限流（键 `otp:{ip}`，5 次/分钟），超限 429（叠加既有 60s/邮箱冷却）
- [x] T011 [P] [US2] 修改 build/vue-app/functions/api/admin/session.ts：onRequestPost 接入限流（键 `adminlogin:{ip}`，10 次/分钟）
- [x] T012 [US2] 修改 build/vue-app/functions/api/auth/login.ts：POST 接入限流（键 `login:{ip}`，10 次/分钟）；新增 Turnstile 校验——env.TURNSTILE_SECRET_KEY 存在时对 body.turnstileToken 调用 Cloudflare siteverify（form-encoded，附 remoteip），token 缺失或校验失败返回 403；密钥未配置时跳过校验（软放行）（依据 plan.md D2）
- [x] T013 [P] [US2] 修改 build/vue-app/src/components/AuthForm.vue：登录模式下、提交按钮上方渲染 Turnstile 组件容器——VITE_TURNSTILE_SITE_KEY 存在时经 window.turnstile.render 显式渲染并获取 token，不存在则不渲染；提交时携带 token（依据 plan.md D2）
- [x] T014 [P] [US2] 修改 build/vue-app/src/composables/useAuth.ts：signIn 增可选第三参 turnstileToken 并写入登录请求 body（与 T13 的取值方式对齐）

**Checkpoint**: US2 完成；限流可本地 wrangler pages dev 验证，Turnstile 未配密钥时为透明软放行

---

## Phase 5: User Story 3 - 密码哈希升级与会话吊销 (Priority: P2)

**Goal**: PBKDF2 600k（惰性升级旧哈希）；session_epoch 吊销机制；web/管理端 JWT ≤ 7 天

**Independent Test**: 存量用户登录成功且 kdf_iterations 更新为 600000；改密后旧 JWT（含设备凭证）请求受保护接口返回 401

**依赖**: T002/T003/T006 已完成；本故事在 T012 之后执行（同文件 login.ts 顺序修改）

- [x] T015 [US3] 修改 build/vue-app/functions/api/auth/login.ts：登录验证使用 row.kdf_iterations（NULL 视为 100000）对应迭代数；验证通过且存量迭代数 < 600000 时用新盐 + 600k 重哈希并 UPDATE（含 kdf_iterations=600000）；签发 JWT 改为携带 epoch（row.session_epoch）与 7 天 TTL（依据 plan.md D3/D4）
- [x] T016 [P] [US3] 修改 build/vue-app/functions/api/auth/register.ts：INSERT users 时写入 kdf_iterations=600000 与 session_epoch=0（依赖 T006 迁移后列存在）
- [x] T017 [US3] 修改 build/vue-app/functions/api/auth/change-password.ts：新密码 600k 哈希并更新 kdf_iterations；UPDATE 同时 `session_epoch = session_epoch + 1`；重签 JWT 携带新 epoch（依据 plan.md D3）
- [x] T018 [P] [US3] 修改 build/vue-app/functions/api/auth/reset-password.ts：600k 哈希 + kdf_iterations 更新 + `session_epoch = session_epoch + 1`
- [x] T019 [US3] 修改 build/vue-app/functions/_shared/auth.ts（requireUser：单次用户查询内校验 session_epoch——token 带 epoch 必须相等，不带 epoch 仅当 row.session_epoch=0 放行，否则 401）与 build/vue-app/functions/_shared/adminAuth.ts（resolveAdmin 同规则校验 epoch；verifyAdminCredentials 增加与 T015 相同的惰性重哈希路径）（依据 plan.md D3/D5）
- [x] T020 [P] [US3] 修改 build/vue-app/functions/api/devices/token.ts：signJwt 显式传 30 天 TTL 并写入签发时的 session_epoch（设备凭证保留 30 天、受 epoch 吊销约束——依据 plan.md D4/D3）

**Checkpoint**: US3 完成；epoch 兼容规则保证部署瞬间存量 token（epoch 0）无感

---

## Phase 6: User Story 4 - 管理端凭证存储加固 (Priority: P2)

**Goal**: 管理端 JWT 从 localStorage 迁至 sessionStorage

**Independent Test**: 管理员登录后凭证位于 sessionStorage；关闭标签页后需重新登录

- [x] T021 [P] [US4] 修改 build/vue-app/src/composables/useAdmin.ts：readAdminToken/writeAdminToken 改用 sessionStorage（键名不变）

---

## Phase 7: User Story 5 - 安全响应头与 XSS 净化 (Priority: P2)

**Goal**: Markdown 输出经 DOMPurify 净化且无内联事件；全站下发六类安全响应头

**Independent Test**: 构建/部署后响应头逐项可见；文章页正常渲染、复制按钮可用且无内联 onclick

- [x] T022 [P] [US5] 修改 build/vue-app/src/components/MarkdownRenderer.vue：renderedHtml 经 DOMPurify.sanitize 输出；fence 复制按钮从内联 onclick 改为 data-copy-target 数据属性；删除 window.copyCode 全局函数；组件根节点加 ref 并挂 click 事件委托完成复制与状态切换（依据 plan.md D9）
- [x] T023 [P] [US5] 修改 build/vue-app/src/components/SearchModal.vue：删除第 56 行死代码 v-html 行（result.matchInContent 恒为假——依据 plan.md D10）及其配套死 CSS（.result-snippet 与 mark 规则）
- [x] T024 [P] [US5] 新建 build/vue-app/public/_headers：全站安全响应头——CSP（default-src 'self'; script-src 'self' https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self' https://api.iconify.design https://github.jetcpp.ccwu.cc https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'，依据 plan.md D8）+ HSTS（max-age=31536000; includeSubDomains）+ X-Content-Type-Options: nosniff + X-Frame-Options: DENY + Referrer-Policy: strict-origin-when-cross-origin + Permissions-Policy（camera/microphone/geolocation 全禁）

**Checkpoint**: US5 完成；dist 构建后 _headers 位于产物根，随 deploy.js 拷贝至仓库根生效

---

## Phase 8: User Story 6 - 数据操作原子性与查询性能 (Priority: P3)

**Goal**: upsert 单语句原子；删号事务化并清理 otp_codes；OAuth-only 用户可自助销号；stats 单查询

**Independent Test**: 删号后无孤儿行；OAuth-only（password_hash 空）用户 DELETE 成功；stats 一次查询返回全部计数

- [x] T025 [P] [US6] 修改 build/vue-app/functions/api/data/[key].ts：PUT 由 DELETE+INSERT 改为单条 `INSERT ... ON CONFLICT(user_id, key) DO UPDATE`（user_data 主键 (user_id,key) 已存在，两方言通用）
- [x] T026 [US6] 修改 build/vue-app/functions/api/auth/account.ts：password_hash 为空的 OAuth-only 用户跳过密码确认；改调 deleteUserCascade（内含 otp_codes 按 email 清理，补齐当前缺失）
- [x] T027 [P] [US6] 修改 build/vue-app/functions/api/admin/users/[id].ts：onRequestDelete 改调 deleteUserCascade
- [x] T028 [P] [US6] 修改 build/vue-app/functions/api/admin/stats.ts：六个 COUNT 收敛为单条多子查询 SELECT（一次往返返回 users/posts/publishedPosts/comments/favorites/history）

**Checkpoint**: US6 完成；生产路径（Supabase）删号经数据库函数单事务执行

---

## Phase 9: User Story 7 - 缓存策略与代理加固 (Priority: P3)

**Goal**: page-edits 可缓存；views 限频；release-proxy 白名单 + diag 移除；avatarUrl 仅 https

**Independent Test**: 白名单外 repo 返回 403；/api/diag 返回 404；http:// 头像被拒

- [x] T029 [P] [US7] 修改 build/vue-app/functions/api/page-edits/index.ts：onRequestGet 响应增加 `Cache-Control: public, max-age=60` 头（json 助手不支持扩展头时内联构造 Response）
- [x] T030 [P] [US7] 修改 build/vue-app/functions/api/posts/[slug].ts：views 自增前经限流模块校验（键 `views:{ip}:{slug}`，30 次/小时），超限跳过自增但仍返回文章
- [x] T031 [P] [US7] 修改 build/vue-app/functions/api/auth/me.ts：avatarUrl 校验正则从 http(s) 收紧为仅 `https://`
- [x] T032 [P] [US7] 修改 build/vue-app/workers/release-proxy.js：新增 repo 白名单（仅 SnishaperTeam/SniShaper 与 SnishaperTeam/snishaper-core，其余 403）；移除 /api/diag 调试端点分支（无调用方遗留，安全等价强化 FR-013——依据 plan.md D7）

**Checkpoint**: 全部用户故事完成

---

## Phase 10: Polish & Cross-Cutting Concerns

**Purpose**: 跨故事收尾

- [x] T033 将部署清单写入 spec/security-audit-fixes/deployment-checklist.md：轮换 `sk_d43e...`（Worker env APP_CLIENT_KEY 新值 + Supabase 侧视需要）、Supabase 控制台应用 T006 迁移、Cloudflare Pages 配置 TURNSTILE_SECRET_KEY、Turnstile 控制台建站点取 sitekey/secret 并配置 `VITE_TURNSTILE_SITE_KEY` 生产值、WAF 全局登录/OTP 限流规则、supabase-proxy 与 release-proxy 两个 Worker 的重新部署（wrangler deploy）、Microsoft OAuth 邮箱验证风险继续接受、git 历史含旧密钥已通过轮换失效

---

## Phase 11: Verification

<!-- verification_scope: build-only -->

**Purpose**: 构建、可部署性与产物级验证（无 UI 验证任务——用户已选 build-only）
- [x] T034 在 build/vue-app 下执行 `bun install` 与 `bun run build`（串行 vitepress × 2 → vite build → deploy 拷贝），修复全部构建/类型错误直至成功

- [x] T035 部署就绪性核验（build 已内含 deploy.js 拷贝）：仓库根存在 _headers 文件、functions 镜像已同步、dist 产物完整；全仓库跟踪文件 grep 确认无 `sk_d43e` 明文密钥、dist JS 产物无内联 onclick 字符串、dist/_headers 含 CSP 等六类安全头

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: 无依赖，立即开始
- **Foundational (Phase 2)**: 依赖 Phase 1（dompurify 就绪）；**阻塞全部用户故事**
- **User Stories (Phase 3-9)**: 全部依赖 Phase 2；故事间除下列文件级顺序外可并行
- **Polish (Phase 10)**: 依赖全部用户故事完成
- **Verification (Phase 11)**: 依赖 Phase 10

### 用户故事内/间硬依赖（同文件顺序）

- **T012 → T015**：login.ts 先做 US2（限流 + Turnstile），再做 US3（惰性重哈希 + epoch）
- **T002/T003/T006 → T015-T020**：US3 全部任务依赖基础类型/签名/迁移
- **T004 → T010/T011/T012/T030**：限流模块先行
- **T005/T006 → T026/T027**：删号助手与迁移先行
- **US4/US5/US6/US7 各任务相互独立**，均可 [P] 并行

### Dependency Graph

```mermaid
graph TD
    T001[T001 bun add dompurify] --> T002[T002 types.ts 扩展]
    T001 --> T004[T004 rateLimit.ts]
    T001 --> T005[T005 userDelete.ts]
    T001 --> T006[T006 迁移文件+schema]
    T002 --> T003[T003 crypto.ts 签名扩展]
    T003 --> T015[T015 login.ts 重哈希+epoch]
    T006 --> T015
    T006 --> T016[T016 register.ts]
    T004 --> T010[T010 otp/send 限流]
    T004 --> T011[T011 admin/session 限流]
    T004 --> T012[T012 login.ts 限流+Turnstile]
    T012 --> T015
    T013[T013 AuthForm Turnstile] --> T014[T014 useAuth.ts 透传]
    T003 --> T017[T017 change-password]
    T003 --> T018[T018 reset-password]
    T002 --> T019[T019 requireUser/resolveAdmin epoch]
    T003 --> T020[T020 devices/token.ts]
    T005 --> T026[T026 account.ts 原子删号]
    T005 --> T027[T027 admin users/[id] 原子删号]
    T007[T007 useMedia 清理] --> T033
    T009[T009 supabase-proxy 分支删除] --> T033
    T015 --> T021[T021 useAdmin sessionStorage]
    T016 --> T022[T022 MarkdownRenderer 净化]
    T022 --> T023[T023 SearchModal 死代码]
    T023 --> T024[T024 _headers]
    T024 --> T025[T025 user_data upsert]
    T025 --> T028[T028 stats 单查询]
    T028 --> T029[T029 page-edits 缓存头]
    T029 --> T030[T030 views 限频]
    T030 --> T031[T031 avatarUrl https]
    T031 --> T032[T032 release-proxy 白名单]
    T032 --> T033[T033 部署清单文档]
    T033 --> T034[T034 bun run build]
    T034 --> T035[T035 部署就绪性核验]
```

（说明：上图为关键链路；[P] 标记任务与其他分支可并行，不必等待关键链）

### Parallel Execution Guide

| Phase | Tasks | Required Files | Execution Notes |
|-------|-------|----------------|-----------------|
| Setup | T001 | package.json | 单任务 |
| Foundational | T004, T005, T006 | 三个互不相交的新文件 | T002/T003 同文件链需串行（types → crypto） |
| US1 | T007, T008, T009 | useMedia.ts / .env × 2 / worker.js | 三任务文件互不相交，可并行 |
| US2 | T010, T011, T013, T014 | otp/send.ts / admin/session.ts / AuthForm.vue / useAuth.ts | 与 T012（login.ts）并行；T013→T014 有软依赖（token 字段名对齐） |
| US3 | T016, T017-T020 | register / change-password / reset-password / auth+adminAuth / devices | T015 必须先于 T016-T020 中涉及同文件者完成；其余可并行 |
| US4 | T021 | useAdmin.ts | 独立 |
| US5 | T022, T023, T024 | MarkdownRenderer.vue / SearchModal.vue / public/_headers | 互不相交，可并行 |
| US6 | T025, T027, T028 | data/[key].ts / admin/users/[id].ts / admin/stats.ts | T026 依赖 T005/T006 完成后与三者并行 |
| US7 | T029, T030, T031, T032 | page-edits / posts/[slug] / me.ts / release-proxy.js | 互不相交，可并行 |

---

## Implementation Strategy

### MVP First (US1 only)

1. Phase 1 Setup → Phase 2 Foundational
2. Phase 3（US1：密钥清理 + 上传封堵）→ 独立验证（grep + 走查）→ 即为最小可交付安全增量

### Incremental Delivery

1. Setup + Foundational → 基础就绪
2. +US1（P1）→ 最高危项消除
3. +US2（P1）→ 暴力破解/邮件轰炸面收敛
4. +US3/US4/US5（P2）→ 凭证与响应头纵深
5. +US6/US7（P3）→ 原子性/缓存/代理收尾
6. Polish + Verification → 构建与部署清单交付

---

## Parallel Example: US1

```text
# US1 三任务文件互不相交，可同时启动：
Task T007: "useMedia.ts 删除 APP_CLIENT_KEY 与 ?k= 拼接"
Task T008: ".env.development/.env.production 移除密钥、加 Turnstile 占位"
Task T009: "supabase-proxy/worker.js 删除 UPLOAD_RE 上传分支"
```

---

## Summary Report

- **总任务数**: 35（T001-T035）
- **按阶段**: Setup 1 / Foundational 5 / US1 3 / US2 5 / US3 6 / US4 1 / US5 3 / US6 4 / US7 4 / Polish 1 / Verification 2
- **按故事**: US1×3、US2×5、US3×6、US4×1、US5×3、US6×4、US7×4（共 26 个故事任务）
- **并行机会**: US1/US5/US7 全部任务可并行；US2/US3/US6 内部多数任务可并行；唯一硬串行链为 types → crypto → login(US2) → login(US3)
- **独立测试标准**: 每个故事的 Checkpoint 均给出不依赖其他故事的验证方式
- **建议 MVP 范围**: Phase 1-3（Setup + Foundational + US1），交付即消除最高危发现（密钥泄露 + 未授权上传）

## Notes

- [P] 任务 = 不同文件、无未完成依赖
- [Story] 标签映射到 spec.md 用户故事
- 本项目无 devecocli/鸿蒙工具链；构建命令为 `bun run build`（build/vue-app 下）
- `.env` 文件为构建期配置，密钥真值配置一律走部署清单（T033）中的控制台操作
