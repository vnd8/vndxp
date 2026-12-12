-- Site text the owner edits in /admin (hero lines, numbers, contact links, the character's lines).
-- The worker also creates this table on first use, so the site works even before this migration is applied.
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
