import { hashPassword, newSalt, signJwt, timingSafeEqual } from '../../_shared/crypto'
import { readBody, str } from '../../_shared/auth'
import { getDb } from '../../_shared/db'
import { checkRate, clientIp, rateLimited } from '../../_shared/rateLimit'
import { fail, json, toPrivateUser, type Env, type UserRow } from '../../_shared/types'

const LOGIN_RATE_LIMIT = 10 // 次/分钟/IP
const KDF_TARGET = 100000 // Workers WebCrypto PBKDF2 硬上限

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  // per-IP 限流（单 isolate 内存态，WAF 全局规则见部署清单）
  if (!checkRate(`login:${clientIp(context.request)}`, LOGIN_RATE_LIMIT, 60_000)) {
    return rateLimited(60)
  }

  const body = await readBody(context.request)
  if (body instanceof Response) return body

  const email = str(body.email).toLowerCase()
  const password = str(body.password)
  if (!email || !password) return fail('请输入邮箱和密码')

  // Turnstile 软门禁（plan.md D2）：配置 TURNSTILE_SECRET_KEY 时强制 siteverify，
  // token 缺失/校验失败 403；未配置时跳过校验（软放行，不阻塞登录）
  const turnstileSecret = context.env.TURNSTILE_SECRET_KEY
  if (turnstileSecret) {
    const turnstileToken = str(body.turnstileToken)
    if (!turnstileToken) return fail('请完成人机验证', 403)
    const ok = await verifyTurnstile(turnstileToken, turnstileSecret, clientIp(context.request))
    if (!ok) return fail('人机验证失败，请重试', 403)
  }

  const row = await getDb(context.env).prepare('SELECT * FROM users WHERE email = ?')
    .bind(email)
    .first<UserRow>()
  if (!row) return fail('邮箱或密码错误', 401)
  if (row.banned) return fail('账号已被封禁', 403)
  if (!row.password_hash) return fail('该账号使用第三方登录，请先设置密码或使用快捷登录', 401)

  // 按行内 kdf_iterations 验证（NULL 视为旧 100k 哈希）
  const iterations = row.kdf_iterations ?? 100000
  const hash = await hashPassword(password, row.password_salt, iterations)
  if (!timingSafeEqual(hash, row.password_hash)) return fail('邮箱或密码错误', 401)

  // 惰性升级：存量低于目标的哈希验证通过后以新盐 + 目标迭代重哈希落库（spec FR-005）
  if (iterations < KDF_TARGET) {
    const salt = newSalt()
    const newHash = await hashPassword(password, salt, KDF_TARGET)
    await getDb(context.env)
      .prepare(
        'UPDATE users SET password_hash = ?, password_salt = ?, kdf_iterations = ?, updated_at = datetime(\'now\') WHERE id = ?',
      )
      .bind(newHash, salt, KDF_TARGET, row.id)
      .run()
  }

  // JWT 携带 session_epoch（吊销校验用，plan.md D3/D4）；默认 TTL 7 天
  const token = await signJwt({ sub: row.id, email: row.email }, context.env.JWT_SECRET, {
    epoch: row.session_epoch,
  })
  return json({ token, user: toPrivateUser(row) })
}

// Cloudflare Turnstile siteverify（form-encoded，附 remoteip）
async function verifyTurnstile(token: string, secret: string, remoteip: string): Promise<boolean> {
  try {
    const form = new URLSearchParams()
    form.set('secret', secret)
    form.set('response', token)
    if (remoteip && remoteip !== 'unknown') form.set('remoteip', remoteip)
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: form,
    })
    const data = (await res.json()) as { success: boolean }
    return data.success === true
  } catch {
    return false
  }
}
