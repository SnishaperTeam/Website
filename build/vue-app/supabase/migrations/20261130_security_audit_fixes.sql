-- 安全审计修复迁移（Postgres / Supabase，在控制台 SQL Editor 手工应用）
-- 1) users 表新增 PBKDF2 迭代版本列与会话纪元列
-- 2) 创建原子删号函数 delete_user（SECURITY DEFINER，单次调用即单事务）

ALTER TABLE users ADD COLUMN IF NOT EXISTS kdf_iterations INTEGER;
ALTER TABLE users ADD COLUMN IF NOT EXISTS session_epoch INTEGER NOT NULL DEFAULT 0;

-- 原子删号：删除 users 及全部关联表（含 otp_codes 按 email 子查询 users）
-- 删除范围与 functions/_shared/userDelete.ts 保持一致
CREATE OR REPLACE FUNCTION delete_user(p_user_id text) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  DELETE FROM comments WHERE post_slug IN (SELECT slug FROM user_posts WHERE author_id = p_user_id);
  DELETE FROM comments WHERE user_id = p_user_id;
  DELETE FROM user_posts WHERE author_id = p_user_id;
  DELETE FROM user_favorites WHERE user_id = p_user_id;
  DELETE FROM user_test_history WHERE user_id = p_user_id;
  DELETE FROM oauth_accounts WHERE user_id = p_user_id;
  DELETE FROM devices WHERE user_id = p_user_id;
  DELETE FROM device_login_codes WHERE user_id = p_user_id;
  DELETE FROM user_data WHERE user_id = p_user_id;
  DELETE FROM otp_codes WHERE email = (SELECT email FROM users WHERE id = p_user_id);
  DELETE FROM users WHERE id = p_user_id;
END;
$$;
