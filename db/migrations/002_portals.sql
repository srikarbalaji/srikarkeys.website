-- ============================================================
-- 002_portals — Student & Parent Portal / Teacher Portal
-- ------------------------------------------------------------
-- Additive migration. Existing rows are preserved. Tables whose
-- CHECK constraints or NOT NULL rules block a requirement are
-- rebuilt (create new, copy, drop, rename) with foreign keys
-- disabled by the migration runner.
--
-- Rubric columns on progress_reports hold JSON:
--   {"score": 1-4, "comment": "..."}
-- ============================================================

/* ---------- users ---------- */
ALTER TABLE users ADD COLUMN updated_at TEXT;
ALTER TABLE users ADD COLUMN last_login_at TEXT;
ALTER TABLE users ADD COLUMN notification_email INTEGER NOT NULL DEFAULT 1;
ALTER TABLE users ADD COLUMN notification_in_app INTEGER NOT NULL DEFAULT 1;
UPDATE users SET updated_at = created_at WHERE updated_at IS NULL;

/* ---------- students ---------- */
ALTER TABLE students ADD COLUMN status TEXT NOT NULL DEFAULT 'active'
  CHECK (status IN ('active', 'paused', 'completed'));
ALTER TABLE students ADD COLUMN contact_email TEXT;
ALTER TABLE students ADD COLUMN address TEXT;
ALTER TABLE students ADD COLUMN emergency_contact TEXT;
ALTER TABLE students ADD COLUMN timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata';
ALTER TABLE students ADD COLUMN updated_at TEXT;

/* ---------- teachers ---------- */
ALTER TABLE teachers ADD COLUMN qualifications TEXT;
ALTER TABLE teachers ADD COLUMN photo_url TEXT;
ALTER TABLE teachers ADD COLUMN timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata';
ALTER TABLE teachers ADD COLUMN updated_at TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_teachers_user ON teachers(user_id);

/* ---------- teacher_students ---------- */
ALTER TABLE teacher_students ADD COLUMN is_primary INTEGER NOT NULL DEFAULT 0;

/* ---------- courses ---------- */
ALTER TABLE courses ADD COLUMN instrument TEXT;
ALTER TABLE courses ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1;
ALTER TABLE courses ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0;

/* ---------- fee plans ---------- */
CREATE TABLE IF NOT EXISTS fee_plans (
  id             TEXT PRIMARY KEY,
  student_id     TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  course_id      TEXT NOT NULL REFERENCES courses(id),
  label          TEXT NOT NULL,
  amount_paise   INTEGER NOT NULL,
  instalments    INTEGER NOT NULL DEFAULT 1,
  billing_day    INTEGER NOT NULL DEFAULT 1,
  discount_paise INTEGER NOT NULL DEFAULT 0,
  discount_note  TEXT,
  active         INTEGER NOT NULL DEFAULT 1,
  created_at     TEXT NOT NULL
);

/* ---------- enrollments ---------- */
ALTER TABLE enrollments ADD COLUMN teacher_id TEXT REFERENCES teachers(id);
ALTER TABLE enrollments ADD COLUMN ended_on TEXT;
ALTER TABLE enrollments ADD COLUMN fee_plan_id TEXT REFERENCES fee_plans(id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_enrollments_active
  ON enrollments(student_id, course_id) WHERE status = 'active';

/* ---------- class sessions: richer states + meeting links ---------- */
CREATE TABLE class_sessions_v2 (
  id                  TEXT PRIMARY KEY,
  course_id           TEXT NOT NULL REFERENCES courses(id),
  teacher_id          TEXT NOT NULL REFERENCES teachers(id),
  student_id          TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  starts_at           TEXT NOT NULL,
  ends_at             TEXT NOT NULL,
  topic               TEXT,
  location            TEXT NOT NULL DEFAULT 'Online',
  status              TEXT NOT NULL DEFAULT 'scheduled'
                        CHECK (status IN ('scheduled', 'completed', 'cancelled', 'rescheduled', 'missed')),
  session_type        TEXT NOT NULL DEFAULT 'regular'
                        CHECK (session_type IN ('regular', 'extra', 'reschedule', 'trial')),
  meeting_url         TEXT,
  meeting_provider    TEXT,
  rescheduled_from_id TEXT REFERENCES class_sessions(id),
  cancellation_reason TEXT,
  cancelled_by_user_id TEXT REFERENCES users(id),
  created_by_user_id  TEXT REFERENCES users(id),
  notes_for_student   TEXT,
  series_id           TEXT,
  duration_minutes    INTEGER,
  created_at          TEXT,
  updated_at          TEXT
);

INSERT INTO class_sessions_v2 (
  id, course_id, teacher_id, student_id, starts_at, ends_at, topic, location,
  status, session_type, duration_minutes, created_at, updated_at
)
SELECT
  id, course_id, teacher_id, student_id, starts_at, ends_at, topic, location,
  status, 'regular',
  CAST(ROUND((julianday(ends_at) - julianday(starts_at)) * 1440) AS INTEGER),
  starts_at, starts_at
FROM class_sessions;

DROP TABLE class_sessions;
ALTER TABLE class_sessions_v2 RENAME TO class_sessions;

CREATE INDEX IF NOT EXISTS idx_sessions_student ON class_sessions(student_id, starts_at);
CREATE INDEX IF NOT EXISTS idx_sessions_teacher ON class_sessions(teacher_id, starts_at);
CREATE INDEX IF NOT EXISTS idx_sessions_status ON class_sessions(status, starts_at);

/* ---------- attendance audit trail ---------- */
ALTER TABLE attendance ADD COLUMN updated_at TEXT;
ALTER TABLE attendance ADD COLUMN updated_by_user_id TEXT REFERENCES users(id);

/* ---------- homework ---------- */
ALTER TABLE homework ADD COLUMN student_instructions TEXT;
ALTER TABLE homework ADD COLUMN status TEXT NOT NULL DEFAULT 'published'
  CHECK (status IN ('draft', 'published', 'archived'));
ALTER TABLE homework ADD COLUMN updated_at TEXT;

ALTER TABLE homework_assignments ADD COLUMN submission_note TEXT;
ALTER TABLE homework_assignments ADD COLUMN submission_url TEXT;
ALTER TABLE homework_assignments ADD COLUMN due_at TEXT;
ALTER TABLE homework_assignments ADD COLUMN reviewed_at TEXT;
ALTER TABLE homework_assignments ADD COLUMN reviewed_by_user_id TEXT REFERENCES users(id);
ALTER TABLE homework_assignments ADD COLUMN completed_at TEXT;

/* ---------- secure files + homework attachments ---------- */
CREATE TABLE IF NOT EXISTS files (
  id                   TEXT PRIMARY KEY,
  storage_key          TEXT NOT NULL UNIQUE,
  original_name        TEXT NOT NULL,
  mime_type            TEXT NOT NULL,
  size_bytes           INTEGER NOT NULL,
  checksum             TEXT NOT NULL,
  uploaded_by_user_id  TEXT NOT NULL REFERENCES users(id),
  student_id           TEXT REFERENCES students(id) ON DELETE CASCADE,
  teacher_id           TEXT REFERENCES teachers(id) ON DELETE SET NULL,
  purpose              TEXT NOT NULL
                         CHECK (purpose IN ('resource', 'submission', 'certificate', 'photo',
                                            'sheet_music', 'audio', 'video')),
  visibility           TEXT NOT NULL DEFAULT 'private'
                         CHECK (visibility IN ('private', 'student', 'course', 'public')),
  created_at           TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_files_student ON files(student_id);
CREATE INDEX IF NOT EXISTS idx_files_teacher ON files(teacher_id);

ALTER TABLE homework_assignments ADD COLUMN submission_file_id TEXT REFERENCES files(id);

CREATE TABLE IF NOT EXISTS homework_files (
  homework_id TEXT NOT NULL REFERENCES homework(id) ON DELETE CASCADE,
  file_id     TEXT NOT NULL REFERENCES files(id) ON DELETE CASCADE,
  label       TEXT,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (homework_id, file_id)
);

CREATE TABLE IF NOT EXISTS homework_links (
  id          TEXT PRIMARY KEY,
  homework_id TEXT NOT NULL REFERENCES homework(id) ON DELETE CASCADE,
  label       TEXT NOT NULL,
  url         TEXT NOT NULL,
  kind        TEXT NOT NULL DEFAULT 'link'
                CHECK (kind IN ('link', 'audio', 'video', 'sheet_music', 'reference')),
  sort_order  INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_homework_links_homework ON homework_links(homework_id);

/* ---------- progress reports: drafts + quarterly rubric ---------- */
CREATE TABLE progress_reports_v2 (
  id                   TEXT PRIMARY KEY,
  student_id           TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  teacher_id           TEXT NOT NULL REFERENCES teachers(id),
  kind                 TEXT NOT NULL CHECK (kind IN ('monthly', 'quarterly')),
  period_label         TEXT NOT NULL,
  quarter              TEXT,
  period_start         TEXT,
  period_end           TEXT,
  summary              TEXT NOT NULL,
  strengths            TEXT,
  focus                TEXT,
  rating               TEXT,
  technical_skills     TEXT,
  sight_reading        TEXT,
  rhythm               TEXT,
  musical_expression   TEXT,
  repertoire           TEXT,
  music_theory         TEXT,
  practice_consistency TEXT,
  next_quarter_goals   TEXT,
  attendance_summary   TEXT,
  status               TEXT NOT NULL DEFAULT 'draft'
                         CHECK (status IN ('draft', 'submitted', 'published', 'returned')),
  published_at         TEXT,
  reviewed_by_user_id  TEXT REFERENCES users(id),
  reviewed_at          TEXT,
  created_at           TEXT,
  updated_at           TEXT
);

INSERT INTO progress_reports_v2 (
  id, student_id, teacher_id, kind, period_label, summary, strengths, focus,
  rating, status, published_at, created_at, updated_at
)
SELECT
  id, student_id, teacher_id, kind, period_label, summary, strengths, focus,
  rating, 'published', published_at, published_at, published_at
FROM progress_reports;

DROP TABLE progress_reports;
ALTER TABLE progress_reports_v2 RENAME TO progress_reports;

CREATE INDEX IF NOT EXISTS idx_reports_student ON progress_reports(student_id);
CREATE INDEX IF NOT EXISTS idx_reports_status ON progress_reports(status, published_at);

/* ---------- feedback: private notes vs shared feedback ---------- */
ALTER TABLE feedback ADD COLUMN visibility TEXT NOT NULL DEFAULT 'shared'
  CHECK (visibility IN ('private', 'shared'));
ALTER TABLE feedback ADD COLUMN subject TEXT;
ALTER TABLE feedback ADD COLUMN homework_assignment_id TEXT
  REFERENCES homework_assignments(id) ON DELETE SET NULL;
ALTER TABLE feedback ADD COLUMN read_at TEXT;
ALTER TABLE feedback ADD COLUMN updated_at TEXT;

/* ---------- fees, adjustments, payments, receipts ---------- */
ALTER TABLE fees ADD COLUMN fee_plan_id TEXT REFERENCES fee_plans(id);
ALTER TABLE fees ADD COLUMN subtotal_paise INTEGER NOT NULL DEFAULT 0;
ALTER TABLE fees ADD COLUMN discount_paise INTEGER NOT NULL DEFAULT 0;
ALTER TABLE fees ADD COLUMN adjustment_paise INTEGER NOT NULL DEFAULT 0;
ALTER TABLE fees ADD COLUMN paid_paise INTEGER NOT NULL DEFAULT 0;
ALTER TABLE fees ADD COLUMN currency TEXT NOT NULL DEFAULT 'INR';
ALTER TABLE fees ADD COLUMN notes TEXT;
ALTER TABLE fees ADD COLUMN created_by_user_id TEXT REFERENCES users(id);
ALTER TABLE fees ADD COLUMN created_at TEXT;
ALTER TABLE fees ADD COLUMN updated_at TEXT;
ALTER TABLE fees ADD COLUMN voided_at TEXT;

UPDATE fees
   SET created_at = due_on,
       subtotal_paise = amount_paise,
       paid_paise = CASE WHEN status = 'paid' THEN amount_paise ELSE 0 END,
       updated_at = due_on
 WHERE subtotal_paise = 0;

CREATE TABLE IF NOT EXISTS fee_adjustments (
  id                 TEXT PRIMARY KEY,
  fee_id             TEXT NOT NULL REFERENCES fees(id) ON DELETE CASCADE,
  kind               TEXT NOT NULL
                       CHECK (kind IN ('discount', 'waiver', 'late_fee', 'correction')),
  amount_paise       INTEGER NOT NULL,
  reason             TEXT NOT NULL,
  created_by_user_id TEXT NOT NULL REFERENCES users(id),
  created_at         TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_fee_adjustments_fee ON fee_adjustments(fee_id);

CREATE TABLE IF NOT EXISTS payments (
  id                   TEXT PRIMARY KEY,
  fee_id               TEXT NOT NULL REFERENCES fees(id) ON DELETE CASCADE,
  student_id           TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  amount_paise         INTEGER NOT NULL,
  paid_on              TEXT NOT NULL,
  method               TEXT NOT NULL,
  reference            TEXT,
  recorded_by_user_id  TEXT NOT NULL REFERENCES users(id),
  created_at           TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_payments_fee ON payments(fee_id);
CREATE INDEX IF NOT EXISTS idx_payments_student ON payments(student_id, paid_on);

CREATE TABLE receipts_v2 (
  id           TEXT PRIMARY KEY,
  payment_id   TEXT UNIQUE REFERENCES payments(id) ON DELETE CASCADE,
  fee_id       TEXT REFERENCES fees(id) ON DELETE CASCADE,
  receipt_no   TEXT NOT NULL UNIQUE,
  amount_paise INTEGER NOT NULL DEFAULT 0,
  method       TEXT,
  issued_on    TEXT NOT NULL,
  created_at   TEXT,
  voided_at    TEXT
);

INSERT INTO receipts_v2 (id, fee_id, receipt_no, amount_paise, method, issued_on)
SELECT r.id, r.fee_id, r.receipt_no,
       COALESCE((SELECT f.amount_paise FROM fees f WHERE f.id = r.fee_id), 0),
       (SELECT f.method FROM fees f WHERE f.id = r.fee_id),
       r.issued_on
FROM receipts r;

DROP TABLE receipts;
ALTER TABLE receipts_v2 RENAME TO receipts;

CREATE INDEX IF NOT EXISTS idx_receipts_fee ON receipts(fee_id);

/* ---------- resources: Music Library taxonomy ---------- */
ALTER TABLE resources ADD COLUMN category TEXT
  CHECK (category IN ('lesson', 'sheet_music', 'theory', 'scales', 'composers',
                      'history', 'sight_reading', 'technique', 'repertoire'));
ALTER TABLE resources ADD COLUMN level TEXT;
ALTER TABLE resources ADD COLUMN instrument TEXT;
ALTER TABLE resources ADD COLUMN audience TEXT NOT NULL DEFAULT 'all'
  CHECK (audience IN ('all', 'student', 'course'));
ALTER TABLE resources ADD COLUMN is_published INTEGER NOT NULL DEFAULT 1;
ALTER TABLE resources ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0;
ALTER TABLE resources ADD COLUMN file_id TEXT REFERENCES files(id);
ALTER TABLE resources ADD COLUMN thumbnail_url TEXT;
ALTER TABLE resources ADD COLUMN updated_at TEXT;

/* ---------- achievements ---------- */
ALTER TABLE achievements ADD COLUMN category TEXT NOT NULL DEFAULT 'award'
  CHECK (category IN ('badge', 'award', 'certificate', 'milestone', 'streak'));
ALTER TABLE achievements ADD COLUMN badge_code TEXT;
ALTER TABLE achievements ADD COLUMN points INTEGER NOT NULL DEFAULT 0;
ALTER TABLE achievements ADD COLUMN icon TEXT;
ALTER TABLE achievements ADD COLUMN certificate_file_id TEXT REFERENCES files(id);
ALTER TABLE achievements ADD COLUMN awarded_by_user_id TEXT REFERENCES users(id);

/* ---------- announcements ---------- */
ALTER TABLE announcements ADD COLUMN status TEXT NOT NULL DEFAULT 'published'
  CHECK (status IN ('draft', 'published'));
ALTER TABLE announcements ADD COLUMN expires_at TEXT;
ALTER TABLE announcements ADD COLUMN pinned INTEGER NOT NULL DEFAULT 0;
ALTER TABLE announcements ADD COLUMN student_id TEXT REFERENCES students(id) ON DELETE CASCADE;
ALTER TABLE announcements ADD COLUMN course_id TEXT REFERENCES courses(id) ON DELETE SET NULL;
ALTER TABLE announcements ADD COLUMN updated_at TEXT;

CREATE INDEX IF NOT EXISTS idx_announcements_live ON announcements(status, published_at);

CREATE TABLE IF NOT EXISTS announcement_reads (
  announcement_id TEXT NOT NULL REFERENCES announcements(id) ON DELETE CASCADE,
  user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  read_at         TEXT NOT NULL,
  PRIMARY KEY (announcement_id, user_id)
);

/* ---------- audit trail ---------- */
CREATE TABLE IF NOT EXISTS audit_log (
  id            TEXT PRIMARY KEY,
  actor_user_id TEXT NOT NULL REFERENCES users(id),
  action        TEXT NOT NULL,
  entity        TEXT NOT NULL,
  entity_id     TEXT NOT NULL,
  detail        TEXT,
  created_at    TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_log(entity, entity_id, created_at);

/* ---------- supporting indexes ---------- */
CREATE INDEX IF NOT EXISTS idx_resources_category ON resources(category, is_published);
CREATE INDEX IF NOT EXISTS idx_progress_reports_teacher ON progress_reports(teacher_id, status);
CREATE INDEX IF NOT EXISTS idx_homework_teacher ON homework(teacher_id, due_at);
CREATE INDEX IF NOT EXISTS idx_fees_status ON fees(student_id, status, due_on);
