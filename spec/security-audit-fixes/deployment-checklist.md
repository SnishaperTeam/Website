# 部署清单（安全审计修复 · 仓库外操作）

以下操作无法通过代码提交完成，需在 Cloudflare / Supabase 控制台或本地 CLI 执行。按顺序逐项核对。

## 1. 轮换已泄露的 `sk_d43e...` 客户端密钥

- 旧密钥 `sk_d43eda3ee3d4...`（完整原文见 git 历史与 Cloudflare 控制台）已泄露于 git 历史（历史重写风险大，不做），必须以轮换方式失效。
- 在 Cloudflare Worker **supabase-proxy** 的环境变量中为 `APP_CLIENT_KEY` 设置全新值（如需同步 Supabase 侧，一并更新）。
- 新值仅留存于 Worker 环境变量，不进入任何仓库文件。

## 2. Supabase 应用数据库迁移

- 进入 Supabase 控制台 → SQL Editor。
- 执行 `build/vue-app/supabase/migrations/20261130_security_audit_fixes.sql` 的全部内容：
  - users 表新增 `kdf_iterations INTEGER`（惰性升级标记）与 `session_epoch INTEGER NOT NULL DEFAULT 0`（会话吊销纪元）两列；
  - 创建 `delete_user(p_user_id text)` SECURITY DEFINER 函数（原子删号）。
- 验证：`\d users` 可见两列；`SELECT delete_user('不存在id')` 不报错。

## 3. 创建 Cloudflare Turnstile 站点

- Cloudflare 控制台 → Turnstile → Add site（域名 jetcpp.ccwu.cc，建议 Managed 模式）。
- 记录 Site Key（公开）与 Secret Key（保密）。

## 4. 配置 Turnstile 环境变量

- Cloudflare Pages 项目（jetcpppages）→ Settings → Environment variables：
  - `TURNSTILE_SECRET_KEY` = Secret Key（服务端 siteverify 用；未配置时登录接口软放行）；
  - `VITE_TURNSTILE_SITE_KEY` = Site Key（**生产环境**构建变量；配置后登录表单渲染人机校验组件）。
- 配置后需重新触发一次构建部署，前端才会渲染 Turnstile 组件。

## 5. Cloudflare WAF 全局限流规则

- 代码内限流为单 isolate 内存态（多 isolate 下非全局精确），需叠加 WAF 全局规则：
  - `/api/auth/login`：10 请求/分钟/IP；
  - `/api/admin/session`：10 请求/分钟/IP；
  - `/api/auth/otp/send`：5 请求/分钟/IP。
- 超限动作建议 Managed Challenge 或 Block。

## 6. 重新部署两个 Worker

- `supabase-proxy`（上传分支已删除）与 `release-proxy`（repo 白名单 + /api/diag 移除）。
- 方式：`wrangler deploy` 或控制台快速编辑重部署。

## 7. Microsoft OAuth 邮箱未验证风险

- 审计发现 Microsoft OAuth 返回的 email 可能未经验证。决策：**继续接受**（不阻塞登录），已知风险留档。

## 8. 本地真值不入库

- 本地开发需填 `.env` 中 `VITE_TURNSTILE_SITE_KEY` 真值时，仅写入 `.env.local`（已 gitignore），**不得**提交到仓库的 `.env.development` / `.env.production`。
