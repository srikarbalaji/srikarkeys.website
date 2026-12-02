-- ============================================================
-- 010_report_review_history — academy review trail
-- ------------------------------------------------------------
-- Additive only. progress_reports.review_note holds the note of
-- the *current* return; this table is the permanent history of
-- every return and resubmission, so a later review can never
-- overwrite the note an earlier one left. No existing row is
-- changed or removed.
--
--   returned     the academy sent the report back with a note
--   resubmitted  the teacher revised and submitted it again
-- ============================================================

CREATE TABLE IF NOT EXISTS report_review_events (
  id            TEXT PRIMARY KEY,
  report_id     TEXT NOT NULL REFERENCES progress_reports(id) ON DELETE CASCADE,
  action        TEXT NOT NULL CHECK (action IN ('returned', 'resubmitted')),
  note          TEXT,
  revision_no   INTEGER,
  actor_user_id TEXT REFERENCES users(id),
  created_at    TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_report_review_events_report
  ON report_review_events(report_id, created_at);

/* Existing returned reports keep the note they already carry. */
INSERT INTO report_review_events
  (id, report_id, action, note, revision_no, actor_user_id, created_at)
SELECT lower(hex(randomblob(16))), r.id, 'returned', r.review_note, NULL,
       r.reviewed_by_user_id, COALESCE(r.reviewed_at, r.updated_at, r.created_at)
  FROM progress_reports r
 WHERE r.review_note IS NOT NULL
   AND NOT EXISTS (
     SELECT 1 FROM report_review_events e WHERE e.report_id = r.id
   );
