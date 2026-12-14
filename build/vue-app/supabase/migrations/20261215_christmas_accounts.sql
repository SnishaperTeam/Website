-- 圣诞树账号体系：昵称 + 密码即可注册（无邮箱），可绑定主站用户（数据合并）
CREATE TABLE IF NOT EXISTS christmas_accounts (
  id TEXT PRIMARY KEY,
  nickname TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  kdf_iterations INTEGER,
  user_id TEXT,
  created_at TEXT NOT NULL DEFAULT (to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS'))
);

CREATE INDEX IF NOT EXISTS idx_christmas_accounts_user ON christmas_accounts (user_id);

ALTER TABLE christmas_trees ADD COLUMN IF NOT EXISTS account_id TEXT;
ALTER TABLE christmas_trees ADD COLUMN IF NOT EXISTS user_id TEXT;

CREATE INDEX IF NOT EXISTS idx_christmas_trees_account ON christmas_trees (account_id);
CREATE INDEX IF NOT EXISTS idx_christmas_trees_user ON christmas_trees (user_id);
