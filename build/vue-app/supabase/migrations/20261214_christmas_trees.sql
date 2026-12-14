-- 圣诞树（无需登录）：树编码 6 位，礼物在平安夜 20:00（UTC+8）解锁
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
