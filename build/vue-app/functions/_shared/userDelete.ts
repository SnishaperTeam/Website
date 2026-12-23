import type { D1Database, D1Statement, Env } from './types'

// 跨后端原子删号（plan.md D1 三层策略）：
//   a) Supabase（生产主路径）：SELECT delete_user(?) 数据库函数，函数体单次调用即单事务；
//   b) 原生 D1 binding：batch 即事务；
//   c) D1 REST 回退：串行执行——非原子（中途失败留孤儿行），仅本地/应急场景。
// 删除范围与 supabase/migrations/20261223_delete_user_christmas.sql 的 delete_user 保持一致。
export async function deleteUserCascade(
  db: D1Database,
  env: Env,
  userId: string,
  email: string,
): Promise<void> {
  if (env.DB_BACKEND === 'supabase' && env.SUPABASE_URL && env.SUPABASE_SECRET_KEY) {
    await db.prepare('SELECT delete_user(?)').bind(userId).run()
    return
  }
  const statements: D1Statement[] = [
    db.prepare('DELETE FROM comments WHERE post_slug IN (SELECT slug FROM user_posts WHERE author_id = ?)')
      .bind(userId),
    db.prepare('DELETE FROM comments WHERE user_id = ?').bind(userId),
    db.prepare('DELETE FROM user_posts WHERE author_id = ?').bind(userId),
    db.prepare('DELETE FROM user_favorites WHERE user_id = ?').bind(userId),
    db.prepare('DELETE FROM user_test_history WHERE user_id = ?').bind(userId),
    db.prepare('DELETE FROM oauth_accounts WHERE user_id = ?').bind(userId),
    db.prepare('DELETE FROM devices WHERE user_id = ?').bind(userId),
    db.prepare('DELETE FROM device_login_codes WHERE user_id = ?').bind(userId),
    db.prepare('DELETE FROM user_data WHERE user_id = ?').bind(userId),
    db.prepare(
      `DELETE FROM christmas_ornaments WHERE tree_code IN (
         SELECT code FROM christmas_trees
         WHERE user_id = ? OR account_id IN (SELECT id FROM christmas_accounts WHERE user_id = ?)
       )`,
    ).bind(userId, userId),
    db.prepare(
      `DELETE FROM christmas_trees
       WHERE user_id = ? OR account_id IN (SELECT id FROM christmas_accounts WHERE user_id = ?)`,
    ).bind(userId, userId),
    db.prepare('DELETE FROM christmas_accounts WHERE user_id = ?').bind(userId),
    db.prepare('DELETE FROM otp_codes WHERE email = ?').bind(email),
    db.prepare('DELETE FROM users WHERE id = ?').bind(userId),
  ]
  if (typeof db.batch === 'function') {
    await db.batch(statements)
    return
  }
  // shortcut: D1 REST 无事务语法，串行非原子；生产走 Supabase delete_user，不进此分支
  for (const statement of statements) {
    await statement.run()
  }
}
