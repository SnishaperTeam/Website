import { getDb } from './db'
import { fail, type Env, type UserRow } from './types'
import { verifyJwt } from './crypto'

export interface AuthedRequest {
  userId: string
  email: string
  row: UserRow
}

export async function requireUser(request: Request, env: Env): Promise<AuthedRequest | Response> {
  const header = request.headers.get('Authorization') || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (!token) return fail('未登录', 401)
  const payload = await verifyJwt(token, env.JWT_SECRET)
  if (!payload) return fail('登录已过期，请重新登录', 401)
  // 设备登录凭证（带 jti）：设备被吊销即失效；网页登录 JWT 无 jti，行为不变
  if (payload.jti) {
    const device = await getDb(env).prepare('SELECT id FROM devices WHERE id = ? AND user_id = ?')
      .bind(payload.jti, payload.sub)
      .first()
    if (!device) return fail('设备登录已失效，请重新登录', 401)
  }
  const row = await getDb(env).prepare('SELECT * FROM users WHERE id = ?')
    .bind(payload.sub)
    .first<UserRow>()
  if (!row) return fail('账号不存在', 401)
  if (row.banned) return fail('账号已被封禁', 403)
  // session_epoch 吊销校验（plan.md D3）：token 带 epoch 必须相等；
  // 不带 epoch 的存量 token（部署前签发）仅当纪元仍为 0 时放行
  if (payload.epoch !== undefined) {
    if (payload.epoch !== row.session_epoch) return fail('登录已过期，请重新登录', 401)
  } else if (row.session_epoch !== 0) {
    return fail('登录已过期，请重新登录', 401)
  }
  return { userId: row.id, email: row.email, row }
}

const MAX_BODY_BYTES = 6 * 1024 * 1024

export async function readBody(request: Request): Promise<Record<string, unknown> | Response> {
  if (Number(request.headers.get('content-length') || '0') > MAX_BODY_BYTES) {
    return fail('请求体过大', 413)
  }
  try {
    const reader = request.body?.getReader()
    if (!reader) return {}
    const chunks: Uint8Array[] = []
    let total = 0
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      total += value.byteLength
      if (total > MAX_BODY_BYTES) {
        await reader.cancel().catch(() => {})
        return fail('请求体过大', 413)
      }
      chunks.push(value)
    }
    if (!total) return {}
    const bytes = new Uint8Array(total)
    let offset = 0
    for (const chunk of chunks) {
      bytes.set(chunk, offset)
      offset += chunk.byteLength
    }
    const raw = new TextDecoder().decode(bytes)
    if (!raw.trim()) return {}
    const data = JSON.parse(raw)
    if (!data || typeof data !== 'object') return fail('请求格式错误', 400)
    return data as Record<string, unknown>
  } catch {
    return fail('请求格式错误', 400)
  }
}

export function str(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}
