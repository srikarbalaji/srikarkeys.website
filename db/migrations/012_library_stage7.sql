-- ============================================================
-- 012_library_stage7 — Admin library, announcements and audit
-- ------------------------------------------------------------
-- Additive: existing rows are copied unchanged. The announcements
-- table is rebuilt only because its CHECK constraints must accept
-- two new audiences (one student, one course group) and an
-- archived state. Every existing column is carried over, ids are
-- preserved, and announcement_reads keeps referencing the table
-- name it already uses. Foreign keys are disabled by the
-- migration runner and re-checked after each file.
-- ============================================================

/* ---------- announcements: targeted audiences + archive ---------- */
CREATE TABLE announcements_v2 (
  id             TEXT PRIMARY KEY,
  title          TEXT NOT NULL,
  body           TEXT NOT NULL,
  audience       TEXT NOT NULL CHECK (audience IN (
                   'all', 'students', 'parents', 'teachers', 'student', 'course')),
  author_user_id TEXT NOT NULL REFERENCES users(id),
  published_at   TEXT NOT NULL,
  status         TEXT NOT NULL DEFAULT 'published'
                   CHECK (status IN ('draft', 'published', 'archived')),
  expires_at     TEXT,
  pinned         INTEGER NOT NULL DEFAULT 0,
  student_id     TEXT REFERENCES students(id) ON DELETE CASCADE,
  course_id      TEXT REFERENCES courses(id) ON DELETE SET NULL,
  updated_at     TEXT
);

INSERT INTO announcements_v2 (
  id, title, body, audience, author_user_id, published_at, status,
  expires_at, pinned, student_id, course_id, updated_at
)
SELECT
  id, title, body, audience, author_user_id, published_at, status,
  expires_at, pinned, student_id, course_id, updated_at
FROM announcements;

DROP TABLE announcements;
ALTER TABLE announcements_v2 RENAME TO announcements;

CREATE INDEX IF NOT EXISTS idx_announcements_live
  ON announcements(status, published_at);
CREATE INDEX IF NOT EXISTS idx_announcements_target
  ON announcements(audience, student_id, course_id);

/* ---------- resources: archive, media provider, thumbnail ---------- */
ALTER TABLE resources ADD COLUMN archived_at TEXT;
ALTER TABLE resources ADD COLUMN material_type TEXT;
ALTER TABLE resources ADD COLUMN video_provider TEXT;
ALTER TABLE resources ADD COLUMN thumbnail_file_id TEXT REFERENCES files(id);
ALTER TABLE resources ADD COLUMN created_by_user_id TEXT REFERENCES users(id);

/* Existing rows keep their meaning; no title, kind or audience changes. */
UPDATE resources
   SET material_type = CASE
         WHEN kind = 'video' THEN 'lesson'
         WHEN kind = 'pdf' THEN 'pdf'
         ELSE 'reference'
       END
 WHERE material_type IS NULL;

CREATE INDEX IF NOT EXISTS idx_resources_library
  ON resources(kind, is_published, archived_at, created_at);

/* ---------- audit trail: filter and paging indexes ---------- */
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_log(created_at);
CREATE INDEX IF NOT EXISTS idx_audit_actor ON audit_log(actor_user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_audit_action ON audit_log(action, created_at);
