CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  nickname TEXT NOT NULL,
  avatar_url TEXT,
  banned INTEGER NOT NULL DEFAULT 0,
  kdf_iterations INTEGER,
  session_epoch INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users (email);

CREATE TABLE IF NOT EXISTS otp_codes (
  email TEXT NOT NULL,
  purpose TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  PRIMARY KEY(email, purpose)
);

-- ===== 设备登录 + 用户 KV 数据（Postgres，已在 Supabase 执行） =====

CREATE TABLE IF NOT EXISTS device_login_codes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  used INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS'))
);

CREATE TABLE IF NOT EXISTS devices (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  device_name TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS'))
);
CREATE INDEX IF NOT EXISTS idx_devices_user_id ON devices (user_id);

CREATE TABLE IF NOT EXISTS user_data (
  user_id TEXT NOT NULL,
  key TEXT NOT NULL,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')),
  PRIMARY KEY (user_id, key)
);

-- ===== 圣诞树（无需登录）：礼物在平安夜 20:00（UTC+8）解锁 =====

CREATE TABLE IF NOT EXISTS christmas_trees (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  reveal_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS'))
);

CREATE TABLE IF NOT EXISTS christmas_ornaments (
  id TEXT PRIMARY KEY,
  tree_code TEXT NOT NULL,
  nickname TEXT NOT NULL,
  item TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS'))
);

CREATE INDEX IF NOT EXISTS idx_christmas_ornaments_tree ON christmas_ornaments (tree_code);

-- 圣诞树名称（可选，主人或管理员可改）
ALTER TABLE christmas_trees ADD COLUMN IF NOT EXISTS name TEXT;

-- ===== 圣诞树账号：昵称+密码注册（无邮箱），可绑定主站用户合并数据 =====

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
