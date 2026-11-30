import { requireAdmin, okJson, type AdminEnv } from '../../_shared/adminAuth'
import { getDb } from '../../_shared/db'

export const onRequestGet = async (context: { request: Request; env: AdminEnv }) => {
  const denied = await requireAdmin(context.request, context.env)
  if (denied) return denied

  const db = getDb(context.env)

  // 六个 COUNT 收敛为单条多子查询 SELECT（一次 DB 往返，spec FR-011 相关性能项）
  const row = await db
    .prepare(
      `SELECT
        (SELECT COUNT(*) FROM users) AS users,
        (SELECT COUNT(*) FROM user_posts) AS posts,
        (SELECT COUNT(*) FROM user_posts WHERE published = 1) AS publishedPosts,
        (SELECT COUNT(*) FROM comments) AS comments,
        (SELECT COUNT(*) FROM user_favorites) AS favorites,
        (SELECT COUNT(*) FROM user_test_history) AS history`,
    )
    .first<{
      users: number
      posts: number
      publishedPosts: number
      comments: number
      favorites: number
      history: number
    }>()

  return okJson({
    stats: {
      users: row?.users ?? 0,
      posts: row?.posts ?? 0,
      publishedPosts: row?.publishedPosts ?? 0,
      comments: row?.comments ?? 0,
      favorites: row?.favorites ?? 0,
      history: row?.history ?? 0,
    },
  })
}
