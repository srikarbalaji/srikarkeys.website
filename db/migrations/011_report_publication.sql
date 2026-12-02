-- ============================================================
-- 011_report_publication — academy publication record
-- ------------------------------------------------------------
-- Additive only: one nullable column and one new table. No
-- existing row, status or revision snapshot is rewritten.
--
--   progress_reports.published_by_user_id
--                            the admin who published the card
--   report_publication_events
--                            published / recalled trail
--
-- progress_reports.published_at already holds the *current*
-- publication timestamp. Every earlier publication is kept in
-- report_publication_events, so republishing a corrected card
-- never erases the fact that an earlier version was published.
-- ============================================================

ALTER TABLE progress_reports ADD COLUMN published_by_user_id TEXT REFERENCES users(id);

CREATE TABLE IF NOT EXISTS report_publication_events (
  id            TEXT PRIMARY KEY,
  report_id     TEXT NOT NULL REFERENCES progress_reports(id) ON DELETE CASCADE,
  action        TEXT NOT NULL CHECK (action IN ('published', 'recalled')),
  revision_no   INTEGER,
  note          TEXT,
  actor_user_id TEXT REFERENCES users(id),
  created_at    TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_report_publication_events_report
  ON report_publication_events(report_id, created_at);

/* Reports published before this migration keep a record of that publication.
   The actor is left NULL rather than guessed: those rows never recorded who
   published them. Nothing else about them is changed. */
INSERT INTO report_publication_events
  (id, report_id, action, revision_no, note, actor_user_id, created_at)
SELECT lower(hex(randomblob(16))), r.id, 'published',
       (SELECT MAX(v.revision_no)
          FROM report_card_revisions v WHERE v.report_id = r.id),
       NULL, NULL, r.published_at
  FROM progress_reports r
 WHERE r.status = 'published'
   AND r.published_at IS NOT NULL
   AND NOT EXISTS (
     SELECT 1 FROM report_publication_events e
      WHERE e.report_id = r.id AND e.action = 'published'
   );
