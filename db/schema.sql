-- ============================================================
-- SRIKEYS ACADEMY — SHARED DATABASE SCHEMA
-- ------------------------------------------------------------
-- One database for the public site, both portals and the future
-- admin dashboard. Roles live on `users`; every portal row is
-- linked back to a user, a student or a teacher.
-- ============================================================

PRAGMA foreign_keys = ON;

-- Applied migration files are tracked here so additive changes run once.
CREATE TABLE IF NOT EXISTS _migrations (
  name       TEXT PRIMARY KEY,
  applied_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name     TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('student', 'parent', 'teacher', 'admin')),
  phone         TEXT,
  created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS students (
  id             TEXT PRIMARY KEY,
  login_user_id  TEXT NOT NULL REFERENCES users(id),
  full_name      TEXT NOT NULL,
  date_of_birth  TEXT,
  programme      TEXT NOT NULL,
  level          TEXT NOT NULL,
  joined_on      TEXT NOT NULL,
  guardian_name  TEXT,
  notes          TEXT
);

-- Parents/guardians share the student's academic view.
CREATE TABLE IF NOT EXISTS student_parents (
  student_id   TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  relationship TEXT NOT NULL,
  PRIMARY KEY (student_id, user_id)
);

CREATE TABLE IF NOT EXISTS teachers (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id),
  title       TEXT,
  instruments TEXT,
  bio         TEXT
);

-- The authorisation boundary for every teacher query.
CREATE TABLE IF NOT EXISTS teacher_students (
  teacher_id  TEXT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  student_id  TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  assigned_on TEXT NOT NULL,
  PRIMARY KEY (teacher_id, student_id)
);

CREATE TABLE IF NOT EXISTS courses (
  id               TEXT PRIMARY KEY,
  slug             TEXT NOT NULL UNIQUE,
  title            TEXT NOT NULL,
  level            TEXT NOT NULL,
  description      TEXT,
  duration_minutes INTEGER NOT NULL DEFAULT 45,
  fee_paise        INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS enrollments (
  id         TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  course_id  TEXT NOT NULL REFERENCES courses(id),
  started_on TEXT NOT NULL,
  status     TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'completed'))
);

CREATE TABLE IF NOT EXISTS class_sessions (
  id         TEXT PRIMARY KEY,
  course_id  TEXT NOT NULL REFERENCES courses(id),
  teacher_id TEXT NOT NULL REFERENCES teachers(id),
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  starts_at  TEXT NOT NULL,
  ends_at    TEXT NOT NULL,
  topic      TEXT,
  location   TEXT NOT NULL DEFAULT 'Online',
  status     TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled'))
);

CREATE TABLE IF NOT EXISTS attendance (
  id              TEXT PRIMARY KEY,
  session_id      TEXT NOT NULL REFERENCES class_sessions(id) ON DELETE CASCADE,
  student_id      TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  status          TEXT NOT NULL CHECK (status IN ('present', 'absent', 'late', 'excused')),
  note            TEXT,
  marked_by       TEXT NOT NULL REFERENCES users(id),
  marked_at       TEXT NOT NULL,
  UNIQUE (session_id, student_id)
);

CREATE TABLE IF NOT EXISTS homework (
  id           TEXT PRIMARY KEY,
  course_id    TEXT NOT NULL REFERENCES courses(id),
  teacher_id   TEXT NOT NULL REFERENCES teachers(id),
  title        TEXT NOT NULL,
  instructions TEXT NOT NULL,
  due_at       TEXT NOT NULL,
  created_at   TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS homework_assignments (
  id              TEXT PRIMARY KEY,
  homework_id     TEXT NOT NULL REFERENCES homework(id) ON DELETE CASCADE,
  student_id      TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  status          TEXT NOT NULL DEFAULT 'assigned' CHECK (status IN ('assigned', 'submitted', 'completed')),
  submitted_at    TEXT,
  teacher_comment TEXT,
  UNIQUE (homework_id, student_id)
);

CREATE TABLE IF NOT EXISTS progress_reports (
  id           TEXT PRIMARY KEY,
  student_id   TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  teacher_id   TEXT NOT NULL REFERENCES teachers(id),
  kind         TEXT NOT NULL CHECK (kind IN ('monthly', 'quarterly')),
  period_label TEXT NOT NULL,
  summary      TEXT NOT NULL,
  strengths    TEXT,
  focus        TEXT,
  rating       TEXT,
  published_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS feedback (
  id         TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  teacher_id TEXT NOT NULL REFERENCES teachers(id),
  session_id TEXT REFERENCES class_sessions(id) ON DELETE SET NULL,
  kind       TEXT NOT NULL DEFAULT 'feedback' CHECK (kind IN ('lesson', 'feedback')),
  body       TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS fees (
  id          TEXT PRIMARY KEY,
  student_id  TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  invoice_no  TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  amount_paise INTEGER NOT NULL,
  due_on      TEXT NOT NULL,
  status      TEXT NOT NULL CHECK (status IN ('paid', 'due', 'overdue')),
  paid_on     TEXT,
  method      TEXT
);

CREATE TABLE IF NOT EXISTS receipts (
  id          TEXT PRIMARY KEY,
  fee_id      TEXT NOT NULL UNIQUE REFERENCES fees(id) ON DELETE CASCADE,
  receipt_no  TEXT NOT NULL UNIQUE,
  issued_on   TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS resources (
  id          TEXT PRIMARY KEY,
  teacher_id  TEXT REFERENCES teachers(id) ON DELETE SET NULL,
  student_id  TEXT REFERENCES students(id) ON DELETE CASCADE,
  course_id   TEXT REFERENCES courses(id) ON DELETE SET NULL,
  title       TEXT NOT NULL,
  description TEXT,
  kind        TEXT NOT NULL CHECK (kind IN ('video', 'pdf', 'link')),
  url         TEXT,
  created_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS achievements (
  id         TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  title      TEXT NOT NULL,
  detail     TEXT,
  awarded_on TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS announcements (
  id           TEXT PRIMARY KEY,
  title        TEXT NOT NULL,
  body         TEXT NOT NULL,
  audience     TEXT NOT NULL CHECK (audience IN ('all', 'students', 'teachers')),
  author_user_id TEXT NOT NULL REFERENCES users(id),
  published_at TEXT NOT NULL
);

-- Server-side sessions. Only the SHA-256 hash of the cookie token is stored.
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expiry ON sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_sessions_student ON class_sessions(student_id, starts_at);
CREATE INDEX IF NOT EXISTS idx_sessions_teacher ON class_sessions(teacher_id, starts_at);
CREATE INDEX IF NOT EXISTS idx_attendance_student ON attendance(student_id);
CREATE INDEX IF NOT EXISTS idx_homework_student ON homework_assignments(student_id);
CREATE INDEX IF NOT EXISTS idx_fees_student ON fees(student_id);
CREATE INDEX IF NOT EXISTS idx_feedback_student ON feedback(student_id);
CREATE INDEX IF NOT EXISTS idx_reports_student ON progress_reports(student_id);
CREATE INDEX IF NOT EXISTS idx_resources_student ON resources(student_id);
