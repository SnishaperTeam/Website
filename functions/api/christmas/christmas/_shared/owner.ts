import { signJwt, verifyJwt } from '../../../_shared/crypto'
import { getDb } from '../../../_shared/db'
import type { Env } from '../../../_shared/types'

// 圣诞树身份：主站 JWT（Bearer）优先，其次圣诞账号 JWT（X-Christmas-Token，scope=christmas）
export interface ChristmasOwner {
  type: 'main' | 'xmas'
  id: string
}

export function bearerToken(request: Request): string {
  const header = request.headers.get('Authorization') || ''
  return header.startsWith('Bearer ') ? header.slice(7).trim() : ''
}

export function xmasTokenOf(request: Request): string {
  return (request.headers.get('X-Christmas-Token') || '').trim()
}

export async function signChristmasJwt(accountId: string, secret: string): Promise<string> {
  const payload = { sub: accountId, email: '', scope: 'christmas' }
  return signJwt(payload, secret, { ttlSeconds: 60 * 60 * 24 * 30 })
}

export async function verifyChristmasJwt(token: string, env: Env): Promise<string | null> {
  if (!token) return null
  const payload = await verifyJwt(token, env.JWT_SECRET)
  if (!payload) return null
  if ((payload as { scope?: string }).scope !== 'christmas') return null
  return payload.sub
}

export async function resolveOwner(request: Request, env: Env): Promise<ChristmasOwner | null> {
  const main = bearerToken(request)
  if (main) {
    const payload = await verifyJwt(main, env.JWT_SECRET)
    if (payload) {
      const row = await getDb(env).prepare('SELECT id, banned FROM users WHERE id = ?')
        .bind(payload.sub)
        .first<{ id: string; banned: number }>()
      if (row && !row.banned) return { type: 'main', id: row.id }
    }
  }
  const accountId = await verifyChristmasJwt(xmasTokenOf(request), env)
  if (!accountId) return null
  const account = await getDb(env).prepare('SELECT id FROM christmas_accounts WHERE id = ?')
    .bind(accountId)
    .first<{ id: string }>()
  return account ? { type: 'xmas', id: account.id } : null
}
