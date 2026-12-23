-- 删号补清理圣诞树数据：与 functions/_shared/userDelete.ts 保持一致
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
  DELETE FROM christmas_ornaments WHERE tree_code IN (
    SELECT code FROM christmas_trees
    WHERE user_id = p_user_id OR account_id IN (SELECT id FROM christmas_accounts WHERE user_id = p_user_id)
  );
  DELETE FROM christmas_trees
  WHERE user_id = p_user_id OR account_id IN (SELECT id FROM christmas_accounts WHERE user_id = p_user_id);
  DELETE FROM christmas_accounts WHERE user_id = p_user_id;
  DELETE FROM otp_codes WHERE email = (SELECT email FROM users WHERE id = p_user_id);
  DELETE FROM users WHERE id = p_user_id;
END;
$$;
