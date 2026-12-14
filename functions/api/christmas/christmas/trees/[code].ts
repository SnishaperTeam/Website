import { getDb } from '../../../_shared/db'
import { fail, json, type Env } from '../../../_shared/types'
import { resolveOwner } from '../../../_shared/owner'

interface OrnamentRow {
  id: string
  item: string
  nickname: string
  message: string
  created_at: string
}

// GET /api/christmas/trees/:code → 树 + 挂件
// 平安夜 20:00（UTC+8）前：只返回挂件种类（昵称和留言保密）
export const onRequestGet = async (context: {
  request: Request
  env: Env
  params: { code: string }
}) => {
  const code = (context.params.code || '').toLowerCase()
  if (!/^[a-z0-9]{6}$/.test(code)) return fail('树编码格式不正确', 404)

  const db = getDb(context.env)
  const tree = await db.prepare('SELECT code, reveal_at, account_id, user_id FROM christmas_trees WHERE code = ?')
    .bind(code)
    .first<{ code: string; reveal_at: string; account_id: string | null; user_id: string | null }>()
  if (!tree) return fail('圣诞树不存在', 404)

  const owner = await resolveOwner(context.request, context.env)
  const mine =
    !!owner &&
    ((owner.type === 'main' && tree.user_id === owner.id) ||
      (owner.type === 'xmas' && tree.account_id === owner.id))

  const revealed = new Date(tree.reveal_at).getTime() <= Date.now()
  const rows = await db.prepare(
    'SELECT id, item, nickname, message, created_at FROM christmas_ornaments WHERE tree_code = ? ORDER BY created_at ASC LIMIT 500',
  )
    .bind(code)
    .all<OrnamentRow>()

  return json({
    code: tree.code,
    revealAt: tree.reveal_at,
    revealed,
    mine,
    ornaments: rows.results.map((row) => (
      revealed
        ? { id: row.id, item: row.item, nickname: row.nickname, message: row.message, createdAt: row.created_at }
        : { id: row.id, item: row.item }
    )),
  })
}
