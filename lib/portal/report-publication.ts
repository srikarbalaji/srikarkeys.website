import { randomUUID } from "node:crypto";
import { all, run } from "@/lib/db";

/**
 * The publication trail for progress reports.
 *
 * `progress_reports.published_at` and `published_by_user_id` describe the
 * current publication only. Every publication and every recall is appended
 * here, so republishing a corrected card preserves the earlier record.
 */

export type ReportPublicationEventRow = {
  id: string;
  action: string;
  revisionNo: number | null;
  note: string | null;
  createdAt: string;
  actorName: string | null;
};

export const publicationActionLabels: Record<string, string> = {
  published: "Published",
  recalled: "Recalled for correction",
};

export function recordReportPublicationEvent(entry: {
  reportId: string;
  action: "published" | "recalled";
  actorUserId: string;
  revisionNo?: number | null;
  note?: string | null;
  createdAt?: string;
}): void {
  run(
    `INSERT INTO report_publication_events
       (id, report_id, action, revision_no, note, actor_user_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    randomUUID(),
    entry.reportId,
    entry.action,
    entry.revisionNo ?? null,
    entry.note ?? null,
    entry.actorUserId,
    entry.createdAt ?? new Date().toISOString(),
  );
}

export function reportPublicationEvents(
  reportId: string,
): ReportPublicationEventRow[] {
  return all<ReportPublicationEventRow>(
    `SELECT e.id, e.action, e.revision_no AS revisionNo, e.note,
            e.created_at AS createdAt, u.full_name AS actorName
       FROM report_publication_events e
       LEFT JOIN users u ON u.id = e.actor_user_id
      WHERE e.report_id = ?
      ORDER BY e.created_at ASC, e.rowid ASC`,
    reportId,
  );
}
