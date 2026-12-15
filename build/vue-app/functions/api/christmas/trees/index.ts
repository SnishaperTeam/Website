import { readBody, str } from '../../../_shared/auth'
import { getDb } from '../../../_shared/db'
import { fail, json, newId, type Env } from '../../../_shared/types'
import { checkRate, clientIp, rateLimited } from '../../../_shared/rateLimit'
import { resolveOwner } from '../_shared/owner'

// 圣诞树：无需登录，POST /api/christmas/trees 创建一棵树并返回分享码
const CODE_CHARS = 'abcdefghjkmnpqrstuvwxyz23456789'
const CODE_LENGTH = 6

// 平安夜 20:00（UTC+8）= 前一天 12:00 UTC；已过今年时刻则取明年
function nextRevealAt(): string {
  const now = Date.now()
  const year = new Date(now + 8 * 3600_000).getUTCFullYear()
  let reveal = Date.UTC(year, 11, 24, 12, 0, 0)
  if (reveal <= now) reveal = Date.UTC(year + 1, 11, 24, 12, 0, 0)
  return new Date(reveal).toISOString()
}

function newCode(): string {
  let code = ''
  while (code.length < CODE_LENGTH) {
    const bytes = crypto.getRandomValues(new Uint8Array(CODE_LENGTH))
    for (const byte of bytes) {
      // 拒绝采样：31 * 8 = 248，剔除高位字节保证取模后均匀
      if (byte >= 248) continue
      code += CODE_CHARS[byte % CODE_CHARS.length]
      if (code.length === CODE_LENGTH) break
    }
  }
  return code
}

interface AllTreeRow {
  code: string
  name: string | null
  reveal_at: string
  created_at: string
  ornament_count: number
  user_nickname: string | null
  account_nickname: string | null
}

// GET /api/christmas/trees → 所有圣诞树（公开：名称 + 创建者昵称 + 创建时间 + 礼物数）
export const onRequestGet = async (context: { request: Request; env: Env }) => {
  const rows = await getDb(context.env)
    .prepare(
      `SELECT t.code, t.name, t.reveal_at, t.created_at,
              (SELECT COUNT(*) FROM christmas_ornaments o WHERE o.tree_code = t.code) AS ornament_count,
              u.nickname AS user_nickname, a.nickname AS account_nickname
       FROM christmas_trees t
       LEFT JOIN users u ON u.id = t.user_id
       LEFT JOIN christmas_accounts a ON a.id = t.account_id
       ORDER BY t.created_at DESC LIMIT 200`,
    )
    .all<AllTreeRow>()

  return json({
    trees: rows.results.map((row) => ({
      code: row.code,
      name: row.name,
      creator: row.user_nickname || row.account_nickname || '匿名',
      createdAt: row.created_at,
      revealAt: row.reveal_at,
      ornaments: row.ornament_count,
    })),
  })
}

export const onRequestPost = async (context: {
  request: Request
  env: Env
}) => {
  if (!checkRate(`xmastree:${clientIp(context.request)}`, 5, 3600_000)) {
    return rateLimited(3600)
  }

  const body = await readBody(context.request)
  if (body instanceof Response) return body

  // 必须登录（主站账号或圣诞账号）才能种树，树归入账号
  const owner = await resolveOwner(context.request, context.env)
  if (!owner) return fail('请先登录主站账号或圣诞账号再种树', 401)

  const name = str(body.name)
  if (name.length > 30) return fail('树名称最多 30 个字符')

  const db = getDb(context.env)
  for (let attempt = 0; attempt < 3; attempt++) {
    const code = newCode()
    const exists = await db.prepare('SELECT 1 FROM christmas_trees WHERE code = ?')
      .bind(code)
      .first()
    if (exists) continue

    const revealAt = nextRevealAt()
    await db.prepare(
      'INSERT INTO christmas_trees (id, code, name, reveal_at, account_id, user_id) VALUES (?, ?, ?, ?, ?, ?)',
    )
      .bind(newId(), code, name || null, revealAt, owner?.type === 'xmas' ? owner.id : null, owner?.type === 'main' ? owner.id : null)
      .run()

    return json({ code, name: name || null, revealAt }, 201)
  }

  return fail('创建失败，请重试', 500)
}
