-- ============================================================================
-- 木木识字 · Cloudflare D1 云端账号 / 同步表结构
-- 执行：npx wrangler d1 execute mumu-cloud --remote --file=./worker/schema.sql
-- （Worker 运行时也会自动 CREATE TABLE IF NOT EXISTS，此文件用于手动初始化/查看）
-- ============================================================================

-- 家长账号（邮箱 + 密码）
CREATE TABLE IF NOT EXISTS users (
  id          TEXT PRIMARY KEY,          -- uuid
  email       TEXT UNIQUE NOT NULL,      -- 小写邮箱
  salt        TEXT NOT NULL,             -- 每用户随机盐（hex）
  pass        TEXT NOT NULL,             -- HMAC-SHA256(AUTH_SECRET, salt:email:password) 的 hex
  created_at  TEXT NOT NULL
);

-- 小朋友档案 + 整库快照（gzip + base64）
CREATE TABLE IF NOT EXISTS children (
  id          TEXT PRIMARY KEY,          -- uuid
  user_id     TEXT NOT NULL,
  name        TEXT NOT NULL,
  avatar      TEXT DEFAULT '',
  pin         TEXT DEFAULT '',
  enc         TEXT DEFAULT 'gzip',       -- 'gzip' | 'raw'
  db_b64      TEXT DEFAULT '',           -- sql.js 整库快照
  updated_at  TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_children_user ON children(user_id);
