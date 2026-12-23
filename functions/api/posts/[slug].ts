import { requireUser } from '../../_shared/auth'
import { getDb } from '../../_shared/db'
import { checkRate, clientIp } from '../../_shared/rateLimit'
import { fail, json, type Env } from '../../_shared/types'
import { requireAdmin, type AdminEnv } from '../../_shared/adminAuth'
import { toPost, type PostRow } from '../../_shared/posts'

const VIEWS_RATE_LIMIT = 30 // 次/小时/IP/slug

export const onRequestGet = async (context: {
  request: Request
  env: AdminEnv
  params: { slug: string }
}) => {
  const slug = context.params.slug
  if (!slug) return fail('缺少 slug', 400)

  const db = getDb(context.env)
  const row = await db.prepare(
    `SELECT p.*, u.nickname FROM user_posts p LEFT JOIN users u ON u.id = p.author_id WHERE p.slug = ?`,
  ).bind(slug).first<PostRow>()
  if (!row) return fail('文章不存在', 404)

  if (!row.published) {
    const auth = await requireUser(context.request, context.env)
    const allowed = !(auth instanceof Response) && (
      auth.userId === row.author_id || (await requireAdmin(context.request, context.env)) === null
    )
    if (!allowed) return fail('文章不存在', 404)
    return json({ post: toPost(row) })
  }

  // views 自增限频（防脚本刷量）：超限跳过自增但仍返回文章（spec FR-012）
  if (checkRate(`views:${clientIp(context.request)}:${slug}`, VIEWS_RATE_LIMIT, 3600_000)) {
    await db.prepare('UPDATE user_posts SET views = views + 1 WHERE id = ?').bind(row.id).run()
    return json({ post: toPost({ ...row, views: row.views + 1 }) })
  }
  return json({ post: toPost(row) })
}
