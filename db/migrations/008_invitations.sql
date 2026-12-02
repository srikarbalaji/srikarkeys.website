-- ============================================================
-- 008_invitations — account invitations and reset links
-- ------------------------------------------------------------
-- Additive only. No existing table, column or row is changed.
--
-- The raw invitation token is NEVER stored: only its SHA-256
-- hash. The token exists once, in the link handed to the admin
-- or emailed to the invitee. A link is single-use, expires
-- (7 days for account invitations, 1 hour for resets) and can
-- be revoked or superseded by a newer link.
--
-- invitation_events is the audit history the Admin Portal shows:
-- created, link copied, email sent/failed, resent, revoked,
-- superseded, accepted and expired.
-- ============================================================

CREATE TABLE IF NOT EXISTS invitations (
  id                 TEXT PRIMARY KEY,
  user_id            TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  student_id         TEXT REFERENCES students(id) ON DELETE CASCADE,
  kind               TEXT NOT NULL CHECK (kind IN ('student', 'teacher', 'parent', 'reset')),
  email              TEXT NOT NULL,
  token_hash         TEXT NOT NULL UNIQUE,
  status             TEXT NOT NULL DEFAULT 'pending'
                       CHECK (status IN ('pending', 'accepted', 'revoked', 'superseded')),
  created_at         TEXT NOT NULL,
  expires_at         TEXT NOT NULL,
  accepted_at        TEXT,
  revoked_at         TEXT,
  created_by_user_id TEXT REFERENCES users(id),
  last_sent_at       TEXT,
  send_count         INTEGER NOT NULL DEFAULT 0,
  delivery_status    TEXT NOT NULL DEFAULT 'pending'
                       CHECK (delivery_status IN ('pending', 'sent', 'failed', 'not_configured')),
  delivery_error     TEXT,
  note               TEXT
);

CREATE INDEX IF NOT EXISTS idx_invitations_user ON invitations(user_id, status);
CREATE INDEX IF NOT EXISTS idx_invitations_expiry ON invitations(status, expires_at);
CREATE INDEX IF NOT EXISTS idx_invitations_email ON invitations(email);
CREATE INDEX IF NOT EXISTS idx_invitations_student ON invitations(student_id);

CREATE TABLE IF NOT EXISTS invitation_events (
  id            TEXT PRIMARY KEY,
  invitation_id TEXT NOT NULL REFERENCES invitations(id) ON DELETE CASCADE,
  event         TEXT NOT NULL CHECK (event IN (
                  'created', 'link_copied', 'email_sent', 'email_failed',
                  'resent', 'revoked', 'superseded', 'accepted', 'expired')),
  actor_user_id TEXT REFERENCES users(id),
  detail        TEXT,
  created_at    TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_invitation_events_invitation
  ON invitation_events(invitation_id, created_at);
