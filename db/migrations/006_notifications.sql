-- ============================================================
-- 006_notifications — portal notification records
-- ------------------------------------------------------------
-- One row per user per event. The UNIQUE constraint is the
-- duplicate prevention: generation uses ON CONFLICT DO NOTHING,
-- so re-running the sync never creates a second notification.
-- Additive only; safe to re-run.
-- ============================================================

CREATE TABLE IF NOT EXISTS notifications (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind       TEXT NOT NULL CHECK (kind IN (
               'homework', 'homework_due', 'resource', 'video',
               'report', 'fee_due', 'schedule', 'announcement')),
  entity     TEXT NOT NULL,
  entity_id  TEXT NOT NULL,
  title      TEXT NOT NULL,
  body       TEXT,
  href       TEXT,
  read_at    TEXT,
  created_at TEXT NOT NULL,
  UNIQUE (user_id, kind, entity, entity_id)
);

CREATE INDEX IF NOT EXISTS idx_notifications_user
  ON notifications(user_id, read_at, created_at);
