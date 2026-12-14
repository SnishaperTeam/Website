import { getDb } from '../../../_shared/db'
import { fail, json, type Env } from '../../../_shared/types'
import { checkRate, clientIp, rateLimited } from '../../../_shared/rateLimit'
import { resolveOwner } from '../../../_shared/owner'

// DELETE /api/christmas/ornaments/:id �?树的主人可以撤下礼物
export const onRequestDelete = async (context: {
  request: Request
  env: Env
  params: { id: string }
}) => {
  if (!checkRate(`xmasdel:${clientIp(context.request)}`, 30, 3600_000)) {
    return rateLimited(3600)
  }

  const id = context.params.id || ''
  if (!/^[0-9a-f-]{36}$/i.test(id)) return fail('礼物不存�?, 404)

  const owner = await resolveOwner(context.request, context.env)
  if (!owner) return fail('请先登录', 401)

  const row = await getDb(context.env)
    .prepare(
      `SELECT o.id, t.account_id, t.user_id
       FROM christmas_ornaments o JOIN christmas_trees t ON t.code = o.tree_code
       WHERE o.id = ?`,
    )
    .bind(id)
    .first<{ id: string; account_id: string | null; user_id: string | null }>()
  if (!row) return fail('礼物不存�?, 404)

  const isOwner =
    (owner.type === 'main' && row.user_id === owner.id) ||
    (owner.type === 'xmas' && row.account_id === owner.id)
  if (!isOwner) return fail('只有树的主人可以撤下礼物', 403)

  await getDb(context.env).prepare('DELETE FROM christmas_ornaments WHERE id = ?')
    .bind(id)
    .run()

  return json({ ok: true })
}
