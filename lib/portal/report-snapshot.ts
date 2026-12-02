import { randomUUID } from "node:crypto";
import { all, one, run } from "@/lib/db";

/**
 * Revision snapshots for progress reports.
 *
 * A revision is the version of a report at the moment it was submitted for
 * review. The snapshot must describe that state — `submitted`, with no
 * publication and no open return — not the state the row happened to be in a
 * few statements earlier.
 *
 * `prior_review` keeps the note the academy saved when returning the report (or
 * when recalling a published card), because submission clears the working row's
 * `review_note`. That way the revision still explains why it was revised.
 *
 * Older snapshots (written before snapshot_version 2) recorded the pre-submit
 * row, so their `report.status` can read `draft` or `returned`. They are left
 * exactly as written and are labelled as legacy in the interface.
 */

const snapshotColumns = `
  period_label, kind, quarter, period_start, period_end, summary, strengths,
  focus, next_quarter_goals, attendance_summary, status, review_note,
  reviewed_at, reviewed_by_user_id, published_at, published_by_user_id`;

export type SnapshotState = Record<string, string | null>;

export function buildReportSnapshot(
  reportId: string,
  nextState: SnapshotState = {},
  options: { clearReview?: boolean } = {},
): string {
  const row = one<SnapshotState>(
    `SELECT ${snapshotColumns} FROM progress_reports WHERE id = ?`,
    reportId,
  );
  const grades = all<{ category: string; grade: string; comment: string | null }>(
    `SELECT category, grade, comment FROM report_card_grades
      WHERE report_id = ?
      ORDER BY CASE category
        WHEN 'attendance' THEN 1 WHEN 'sight_reading' THEN 2 WHEN 'aural' THEN 3
        WHEN 'musical_expression' THEN 4 WHEN 'theory' THEN 5
        WHEN 'practical' THEN 6 WHEN 'technique' THEN 7 END`,
    reportId,
  );

  if (!row) {
    return JSON.stringify({ snapshot_version: 2, report: null, grades: [] });
  }

  const priorReview =
    options.clearReview && (row.review_note || row.published_at)
      ? {
          note: row.review_note,
          reviewed_at: row.reviewed_at,
          reviewed_by_user_id: row.reviewed_by_user_id,
          published_at: row.published_at,
        }
      : null;

  const report: SnapshotState = { ...row, ...nextState };
  if (options.clearReview) {
    report.review_note = null;
    report.reviewed_at = null;
    report.reviewed_by_user_id = null;
    report.published_at = null;
    report.published_by_user_id = null;
  }

  return JSON.stringify({
    snapshot_version: 2,
    report,
    grades,
    prior_review: priorReview,
  });
}

export function latestRevisionNo(reportId: string): number {
  return (
    one<{ n: number }>(
      "SELECT COALESCE(MAX(revision_no), 0) AS n FROM report_card_revisions WHERE report_id = ?",
      reportId,
    )?.n ?? 0
  );
}

/**
 * Appends the next revision. Must run inside the caller's transaction so the
 * revision, the status change and the review event commit together.
 */
export function appendRevision(entry: {
  reportId: string;
  actorUserId: string;
  note: string;
  nextState?: SnapshotState;
  clearReview?: boolean;
  createdAt: string;
}): number {
  const revisionNo = latestRevisionNo(entry.reportId) + 1;
  const snapshot = buildReportSnapshot(entry.reportId, entry.nextState, {
    clearReview: entry.clearReview,
  });
  run(
    `INSERT INTO report_card_revisions
       (id, report_id, revision_no, snapshot, note, created_by_user_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    randomUUID(),
    entry.reportId,
    revisionNo,
    snapshot,
    entry.note,
    entry.actorUserId,
    entry.createdAt,
  );
  return revisionNo;
}
