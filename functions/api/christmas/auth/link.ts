import { getDb } from '../../../_shared/db'
import { fail, json, type Env } from '../../../_shared/types'
import { bearerToken, verifyChristmasJwt, xmasTokenOf } from '../_shared/owner'
import { verifyJwt } from '../../../_shared/crypto'

// POST /api/christmas/auth/link → 主站登录 + 圣诞账号同时在线时，把圣诞账号及名下的树合并到主站账号
export const onRequestPost = async (context: { request: Request; env: Env }) => {
  const mainPayload = await verifyJwt(bearerToken(context.request), context.env.JWT_SECRET)
  let mainId: string | null = null
  if (mainPayload) {
    const row = await getDb(context.env).prepare('SELECT id, banned FROM users WHERE id = ?')
      .bind(mainPayload.sub)
      .first<{ id: string; banned: number }>()
    if (row && !row.banned) mainId = row.id
  }
  const accountId = await verifyChristmasJwt(xmasTokenOf(context.request), context.env)
  if (!mainId || !accountId) return fail('需要主站登录和圣诞账号同时在线', 401)

  const db = getDb(context.env)
  const account = await db.prepare('SELECT user_id FROM christmas_accounts WHERE id = ?')
    .bind(accountId)
    .first<{ user_id: string | null }>()
  if (!account) return fail('圣诞账号不存在', 404)
  if (account.user_id && account.user_id !== mainId) {
    return fail('该圣诞账号已绑定其他主站账号', 409)
  }

  await db.prepare('UPDATE christmas_accounts SET user_id = ? WHERE id = ?')
    .bind(mainId, accountId)
    .run()
  await db.prepare('UPDATE christmas_trees SET user_id = ? WHERE account_id = ? AND user_id IS NULL')
    .bind(mainId, accountId)
    .run()

  return json({ ok: true })
}
