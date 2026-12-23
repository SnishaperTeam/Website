import { hashPassword, newSalt, signJwt, timingSafeEqual, verifyJwt } from './crypto'
import { getDb } from './db'
import { toPrivateUser, type Env, type UserRow } from './types'

export interface AdminEnv extends Env {
  NOTICE_ADMIN_EMAIL?: string
}

export function adminEmailList(env: AdminEnv): string[] {
  return (env.NOTICE_ADMIN_EMAIL || '')
    .toLowerCase()
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

export function isAdminEmail(email: string, env: AdminEnv): boolean {
  return adminEmailList(env).includes(email.toLowerCase())
}

export async function verifyAdminCredentials(
  email: string,
  password: string,
  env: AdminEnv,
): Promise<UserRow | null> {
  if (!email || !password) return null
  const row = await getDb(env)
    .prepare('SELECT * FROM users WHERE email = ?')
    .bind(email.toLowerCase())
    .first<UserRow>()
  if (!row || row.banned || !row.password_hash) return null
  if (!isAdminEmail(row.email, env)) return null
  // 按行内 kdf_iterations 验证（NULL 视为旧 100k 哈希）
  const iterations = row.kdf_iterations ?? 100000
  const hash = await hashPassword(password, row.password_salt, iterations)
  if (!timingSafeEqual(hash, row.password_hash)) return null
  // 惰性升级：存量低迭代哈希验证通过后以新盐 + 100k 重哈希落库（Workers 上限，与 login.ts 一致）
  if (iterations < 100000) {
    const salt = newSalt()
    const newHash = await hashPassword(password, salt, 100000)
    await getDb(env)
      .prepare(
        'UPDATE users SET password_hash = ?, password_salt = ?, kdf_iterations = ?, updated_at = datetime(\'now\') WHERE id = ?',
      )
      .bind(newHash, salt, 100000, row.id)
      .run()
  }
  return row
}

export async function issueAdminSession(email: string, password: string, env: AdminEnv) {
  const row = await verifyAdminCredentials(email, password, env)
  if (!row) return null
  const token = await signJwt({ sub: row.id, email: row.email }, env.JWT_SECRET, {
    epoch: row.session_epoch,
  })
  return { token, user: toPrivateUser(row) }
}

export async function resolveAdmin(request: Request, env: AdminEnv): Promise<UserRow | null> {
  const header = request.headers.get('Authorization') || ''
  const bearer = header.toLowerCase().startsWith('bearer ') ? header.slice(7).trim() : ''
  if (!bearer) return null
  const payload = await verifyJwt(bearer, env.JWT_SECRET)
  if (!payload?.sub) return null
  const row = await getDb(env)
    .prepare('SELECT * FROM users WHERE id = ?')
    .bind(payload.sub)
    .first<UserRow>()
  if (!row || row.banned) return null
  if (!isAdminEmail(row.email, env)) return null
  // session_epoch 吊销校验：规则与 requireUser 一致（plan.md D3/D5）
  if (payload.epoch !== undefined) {
    if (payload.epoch !== row.session_epoch) return null
  } else if (row.session_epoch !== 0) {
    return null
  }
  return row
}

export async function requireAdmin(request: Request, env: AdminEnv): Promise<Response | null> {
  if (await resolveAdmin(request, env)) return null
  return failJson('unauthorized', 401)
}

export function failJson(error: string, status: number): Response {
  return new Response(JSON.stringify({ ok: false, error }), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  })
}

export function okJson(data: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify({ ok: true, ...data }), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  })
}
