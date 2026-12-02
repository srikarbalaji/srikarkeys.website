import { randomUUID } from "node:crypto";
import { all, run } from "@/lib/db";

/**
 * The academy review trail for progress reports.
 *
 * `progress_reports.review_note` only describes the latest return. Every
 * return and every resubmission is also appended here, so the note an earlier
 * reviewer wrote stays readable after the report has moved on.
 */

export type ReportReviewEventRow = {
  id: string;
  action: string;
  note: string | null;
  revisionNo: number | null;
  createdAt: string;
  actorName: string | null;
  actorRole: string | null;
};

export function recordReportReviewEvent(entry: {
  reportId: string;
  action: "returned" | "resubmitted";
  actorUserId: string;
  note?: string | null;
  revisionNo?: number | null;
  createdAt?: string;
}): void {
  run(
    `INSERT INTO report_review_events
       (id, report_id, action, note, revision_no, actor_user_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    randomUUID(),
    entry.reportId,
    entry.action,
    entry.note ?? null,
    entry.revisionNo ?? null,
    entry.actorUserId,
    entry.createdAt ?? new Date().toISOString(),
  );
}

export function reportReviewEvents(reportId: string): ReportReviewEventRow[] {
  return all<ReportReviewEventRow>(
    `SELECT e.id, e.action, e.note, e.revision_no AS revisionNo,
            e.created_at AS createdAt, u.full_name AS actorName,
            u.role AS actorRole
       FROM report_review_events e
       LEFT JOIN users u ON u.id = e.actor_user_id
      WHERE e.report_id = ?
      ORDER BY e.created_at ASC`,
    reportId,
  );
}

export const reviewActionLabels: Record<string, string> = {
  returned: "Returned to teacher",
  resubmitted: "Resubmitted by teacher",
};
