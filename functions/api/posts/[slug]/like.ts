import { getDb } from '../../../_shared/db'
import { checkRate, clientIp, rateLimited } from '../../../_shared/rateLimit'
import { fail, json, type Env } from '../../../_shared/types'

const LIKE_RATE_LIMIT = 10 // 次/小时/IP/slug

export const onRequestPost = async (context: {
  request: Request
  env: Env
  params: { slug: string }
}) => {
  if (!checkRate(`like:${clientIp(context.request)}:${context.params.slug}`, LIKE_RATE_LIMIT, 3600_000)) {
    return rateLimited(3600)
  }

  const db = getDb(context.env)
  const row = await db
    .prepare('SELECT id, likes FROM user_posts WHERE slug = ? AND published = 1')
    .bind(context.params.slug)
    .first<{ id: string; likes: number }>()
  if (!row) return fail('文章不存在', 404)

  const updated = await db
    .prepare('UPDATE user_posts SET likes = likes + 1 WHERE id = ? RETURNING likes')
    .bind(row.id)
    .first<{ likes: number }>()
  const likes = typeof updated?.likes === 'number'
    ? updated.likes
    : (await db.prepare('SELECT likes FROM user_posts WHERE id = ?').bind(row.id).first<{ likes: number }>())?.likes ?? row.likes + 1
  return json({ likes })
}
