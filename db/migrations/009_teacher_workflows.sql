-- ============================================================
-- 009_teacher_workflows — teacher teaching & assessment records
-- ------------------------------------------------------------
-- Additive only: new nullable columns, indexes, and a backfill
-- that copies existing dates into the new columns. No table is
-- rebuilt, no row is deleted and no existing value is changed.
--
--   homework.issued_on        issue date the teacher sets
--   feedback.observed_on      date of a progress observation
--   progress_reports.review_note
--                             admin note when a report is returned
--
-- Attendance duplicates are already impossible: the existing
-- UNIQUE (session_id, student_id) constraint is the guard.
-- ============================================================

ALTER TABLE homework ADD COLUMN issued_on TEXT;

ALTER TABLE feedback ADD COLUMN observed_on TEXT;

ALTER TABLE progress_reports ADD COLUMN review_note TEXT;

/* Existing records get the date they were created, never a guessed one. */
UPDATE homework
   SET issued_on = substr(created_at, 1, 10)
 WHERE issued_on IS NULL AND created_at IS NOT NULL;

UPDATE feedback
   SET observed_on = substr(created_at, 1, 10)
 WHERE observed_on IS NULL AND created_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_feedback_teacher_student
  ON feedback(teacher_id, student_id, created_at);

CREATE INDEX IF NOT EXISTS idx_feedback_visibility
  ON feedback(student_id, visibility, created_at);

CREATE INDEX IF NOT EXISTS idx_assignments_status
  ON homework_assignments(status, reviewed_at);

CREATE INDEX IF NOT EXISTS idx_reports_teacher_status
  ON progress_reports(teacher_id, status, updated_at);
