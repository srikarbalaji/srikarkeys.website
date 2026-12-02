-- ============================================================
-- 007_admin_accounts — account and announcement improvements
-- ------------------------------------------------------------
-- * users.must_change_password / users.deactivated_at   (provisioning)
-- * homework.category                                   (homework taxonomy)
-- * one student record per login                        (account integrity)
-- * announcement_recipients                             (targeted notices)
-- * announcements.audience gains 'parents'
--
-- SQLite cannot alter a CHECK constraint, so announcements is
-- rebuilt with the same column list plus the new audience value.
-- The runner disables foreign keys for the migration and verifies
-- integrity afterwards; no row is changed or dropped.
-- ============================================================

ALTER TABLE users ADD COLUMN must_change_password INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN deactivated_at TEXT;

ALTER TABLE homework ADD COLUMN category TEXT
  CHECK (category IN ('piano_practice', 'keyboard_practice', 'music_theory',
                      'theory_worksheet', 'sheet_music', 'listening', 'other'));

CREATE UNIQUE INDEX IF NOT EXISTS idx_students_login_user
  ON students(login_user_id);

CREATE TABLE IF NOT EXISTS announcement_recipients (
  announcement_id TEXT NOT NULL REFERENCES announcements(id) ON DELETE CASCADE,
  user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at      TEXT NOT NULL,
  PRIMARY KEY (announcement_id, user_id)
);

/* ---------- announcements v2: audience includes parents ---------- */
CREATE TABLE IF NOT EXISTS announcements_v2 (
  id             TEXT PRIMARY KEY,
  title          TEXT NOT NULL,
  body           TEXT NOT NULL,
  audience       TEXT NOT NULL CHECK (audience IN (
                   'all', 'students', 'parents', 'teachers')),
  author_user_id TEXT NOT NULL REFERENCES users(id),
  published_at   TEXT NOT NULL,
  status         TEXT NOT NULL DEFAULT 'published'
                   CHECK (status IN ('draft', 'published')),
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
FROM announcements
WHERE id NOT IN (SELECT id FROM announcements_v2);

DROP TABLE announcements;
ALTER TABLE announcements_v2 RENAME TO announcements;

CREATE INDEX IF NOT EXISTS idx_announcements_live
  ON announcements(status, published_at);
