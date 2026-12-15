import { fail, json, type Env } from '../../_shared/types'
import { getDb } from '../../_shared/db'
import { resolveOwner } from './_shared/owner'

interface TreeRow {
  code: string
  name: string | null
  reveal_at: string
  created_at: string
  ornament_count: number
}

// GET /api/christmas/my-trees → 当前身份（主站用户或圣诞账号）名下的树
export const onRequestGet = async (context: { request: Request; env: Env }) => {
  const owner = await resolveOwner(context.request, context.env)
  if (!owner) return fail('请先登录', 401)

  const where = owner.type === 'main' ? 't.user_id = ?' : 't.account_id = ?'
  const rows = await getDb(context.env)
    .prepare(
      `SELECT t.code, t.name, t.reveal_at, t.created_at,
              (SELECT COUNT(*) FROM christmas_ornaments o WHERE o.tree_code = t.code) AS ornament_count
       FROM christmas_trees t WHERE ${where} ORDER BY t.created_at DESC LIMIT 200`,
    )
    .bind(owner.id)
    .all<TreeRow>()

  return json({
    trees: rows.results.map((row) => ({
      code: row.code,
      name: row.name,
      revealAt: row.reveal_at,
      createdAt: row.created_at,
      ornaments: row.ornament_count,
    })),
  })
}
