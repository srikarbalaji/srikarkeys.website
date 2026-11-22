-- ============================================================
-- 003_enquiries — public website enquiry submissions
-- ------------------------------------------------------------
-- Additive only. No existing table, column or row is touched.
--
-- One row per enquiry submitted through the public website.
-- Deliberately collects only what the academy needs to reply:
-- a guardian contact, the student's name and age, the programme
-- of interest and what the family told us.
--
-- Enquiries are never exposed on the public site. Email delivery
-- is tracked separately (email_status) so a provider failure can
-- never make a stored enquiry disappear.
-- ============================================================

CREATE TABLE IF NOT EXISTS enquiries (
  id             TEXT PRIMARY KEY,
  guardian_name  TEXT NOT NULL,
  student_name   TEXT NOT NULL,
  email          TEXT NOT NULL,
  phone          TEXT NOT NULL,
  student_age    INTEGER NOT NULL CHECK (student_age BETWEEN 3 AND 99),
  course         TEXT NOT NULL CHECK (course IN ('Piano', 'Keyboard', 'Music Theory')),
  experience     TEXT,
  message        TEXT,
  status         TEXT NOT NULL DEFAULT 'new'
                 CHECK (status IN ('new', 'contacted', 'enrolled', 'closed', 'spam')),
  email_status   TEXT NOT NULL DEFAULT 'pending'
                 CHECK (email_status IN ('pending', 'sent', 'failed', 'not_configured')),
  email_error    TEXT,
  source         TEXT NOT NULL DEFAULT 'contact-page',
  created_at     TEXT NOT NULL,
  updated_at     TEXT
);

-- Newest-first listing for the future admin view and any hand query.
CREATE INDEX IF NOT EXISTS idx_enquiries_created_at ON enquiries(created_at DESC);

-- Triage by status, e.g. WHERE status = 'new'.
CREATE INDEX IF NOT EXISTS idx_enquiries_status ON enquiries(status, created_at DESC);

-- Duplicate detection and "has this family enquired before?".
CREATE INDEX IF NOT EXISTS idx_enquiries_email ON enquiries(email);
