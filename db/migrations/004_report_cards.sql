-- ============================================================
-- 004_report_cards — SriKeys assessment framework
-- ------------------------------------------------------------
-- The seven-category, six-grade report card required by the
-- academy brief. The legacy 1-4 rubric columns on
-- progress_reports are left untouched: they express a different
-- scale, so no grade is invented by converting them.
--
-- report_card_revisions keeps a snapshot of a report before it is
-- re-published, so historical assessments are never overwritten.
-- Additive only; safe to re-run.
-- ============================================================

CREATE TABLE IF NOT EXISTS report_card_grades (
  id         TEXT PRIMARY KEY,
  report_id  TEXT NOT NULL REFERENCES progress_reports(id) ON DELETE CASCADE,
  category   TEXT NOT NULL CHECK (category IN (
               'attendance', 'sight_reading', 'aural', 'musical_expression',
               'theory', 'practical', 'technique')),
  grade      TEXT NOT NULL CHECK (grade IN (
               'outstanding', 'excellent', 'very_good', 'good',
               'satisfactory', 'fair')),
  comment    TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT,
  UNIQUE (report_id, category)
);

CREATE INDEX IF NOT EXISTS idx_report_card_grades_report
  ON report_card_grades(report_id);

CREATE TABLE IF NOT EXISTS report_card_revisions (
  id                 TEXT PRIMARY KEY,
  report_id          TEXT NOT NULL REFERENCES progress_reports(id) ON DELETE CASCADE,
  revision_no        INTEGER NOT NULL,
  snapshot           TEXT NOT NULL,
  note               TEXT,
  created_by_user_id TEXT REFERENCES users(id),
  created_at         TEXT NOT NULL,
  UNIQUE (report_id, revision_no)
);

CREATE INDEX IF NOT EXISTS idx_report_card_revisions_report
  ON report_card_revisions(report_id, revision_no);
