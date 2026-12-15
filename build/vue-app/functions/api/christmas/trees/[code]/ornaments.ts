import { readBody, str } from '../../../../_shared/auth'
import { getDb } from '../../../../_shared/db'
import { fail, json, newId, type Env } from '../../../../_shared/types'
import { checkRate, clientIp, rateLimited } from '../../../../_shared/rateLimit'

// POST /api/christmas/trees/:code/ornaments → 在树上挂一件礼物（必须填昵称）
const ITEMS = [
  'mingcute:star-topper-fill',
  'mingcute:bell-ringing-fill',
  'mingcute:candy-fill',
  'mingcute:gift-fill',
  'mingcute:sock-fill',
  'mingcute:snowflake-fill',
  'mingcute:light-snow-fill',
  'mingcute:heart-fill',
]
const MAX_ORNAMENTS = 200

export const onRequestPost = async (context: {
  request: Request
  env: Env
  params: { code: string }
}) => {
  if (!checkRate(`xmaornament:${clientIp(context.request)}`, 10, 3600_000)) {
    return rateLimited(3600)
  }

  const code = (context.params.code || '').toLowerCase()
  if (!/^[a-z0-9]{6}$/.test(code)) return fail('树编码格式不正确', 404)

  const body = await readBody(context.request)
  if (body instanceof Response) return body

  const nickname = str(body.nickname).trim()
  if (!nickname) return fail('请填写昵称')
  if (nickname.length > 30) return fail('昵称过长')

  const item = str(body.item)
  if (!ITEMS.includes(item)) return fail('请选择要挂的礼物')

  const message = str(body.message).trim()
  if (message.length > 200) return fail('留言过长')

  const db = getDb(context.env)
  const tree = await db.prepare('SELECT code FROM christmas_trees WHERE code = ?')
    .bind(code)
    .first()
  if (!tree) return fail('圣诞树不存在', 404)

  const count = await db.prepare('SELECT COUNT(*) AS n FROM christmas_ornaments WHERE tree_code = ?')
    .bind(code)
    .first<{ n: number }>()
  if (count && count.n >= MAX_ORNAMENTS) return fail('这棵树的礼物已经挂满啦', 400)

  const id = newId()
  await db.prepare(
    'INSERT INTO christmas_ornaments (id, tree_code, nickname, item, message) VALUES (?, ?, ?, ?, ?)',
  )
    .bind(id, code, nickname, item, message)
    .run()

  return json({ id, item }, 201)
}
