-- ============================================================
-- 005_calendar_events — academy calendar
-- ------------------------------------------------------------
-- Holidays, examinations, performances, closures and other
-- academy events. Classes stay in class_sessions; the calendar
-- reads both so there is never a second copy of a schedule.
-- Additive only; safe to re-run.
-- ============================================================

CREATE TABLE IF NOT EXISTS calendar_events (
  id                 TEXT PRIMARY KEY,
  title              TEXT NOT NULL,
  description        TEXT,
  kind               TEXT NOT NULL CHECK (kind IN (
                       'holiday', 'exam', 'performance', 'event', 'closure')),
  starts_at          TEXT NOT NULL,
  ends_at            TEXT,
  all_day            INTEGER NOT NULL DEFAULT 0,
  audience           TEXT NOT NULL DEFAULT 'all'
                       CHECK (audience IN ('all', 'students', 'teachers', 'parents')),
  location           TEXT,
  created_by_user_id TEXT REFERENCES users(id),
  created_at         TEXT NOT NULL,
  updated_at         TEXT
);

CREATE INDEX IF NOT EXISTS idx_calendar_events_starts
  ON calendar_events(starts_at);
