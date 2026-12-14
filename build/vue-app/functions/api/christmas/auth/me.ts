import { getDb } from '../../../_shared/db'
import { fail, json, type Env } from '../../../_shared/types'
import { verifyChristmasJwt, xmasTokenOf } from '../_shared/owner'

// GET /api/christmas/auth/me → 当前圣诞账号（X-Christmas-Token）
export const onRequestGet = async (context: { request: Request; env: Env }) => {
  const accountId = await verifyChristmasJwt(xmasTokenOf(context.request), context.env)
  if (!accountId) return fail('未登录圣诞账号', 401)

  const row = await getDb(context.env)
    .prepare('SELECT id, nickname, user_id FROM christmas_accounts WHERE id = ?')
    .bind(accountId)
    .first<{ id: string; nickname: string; user_id: string | null }>()
  if (!row) return fail('账号不存在', 401)

  return json({ id: row.id, nickname: row.nickname, linkedMain: !!row.user_id })
}
