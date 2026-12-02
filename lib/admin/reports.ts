import { all, one, run, transaction } from "@/lib/db";
import { recordAudit } from "@/lib/portal/audit";
import {
  clearReportPublishedNotifications,
  notifyReportPublished,
} from "@/lib/portal/notifications";
import { recordReportReviewEvent } from "@/lib/portal/report-review";
import { recordReportPublicationEvent } from "@/lib/portal/report-publication";
import { appendRevision, latestRevisionNo } from "@/lib/portal/report-snapshot";

/**
 * Admin-side report review and publication.
 *
 * Reading is academy-wide. Writing covers the three academy decisions:
 * returning a submitted report for revision, publishing it to the student and
 * their linked parents, and recalling a published card so a correction can be
 * made. A publication is never overwritten in place: the version that was
 * published stays in the revision history and in report_publication_events.
 */

export type AdminReportRow = {
  id: string;
  studentId: string;
  studentName: string;
  teacherId: string;
  teacherName: string | null;
  kind: string;
  periodLabel: string;
  quarter: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  summary: string;
  strengths: string | null;
  focus: string | null;
  nextQuarterGoals: string | null;
  attendanceSummary: string | null;
  status: string;
  reviewNote: string | null;
  reviewedAt: string | null;
  reviewedByName: string | null;
  publishedAt: string | null;
  publishedByUserId: string | null;
  publishedByName: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  gradeCount: number;
  revisionNo: number;
};

const reportColumns = `
  r.id, r.student_id AS studentId, s.full_name AS studentName,
  r.teacher_id AS teacherId, tu.full_name AS teacherName,
  r.kind, r.period_label AS periodLabel, r.quarter,
  r.period_start AS periodStart, r.period_end AS periodEnd,
  r.summary, r.strengths, r.focus,
  r.next_quarter_goals AS nextQuarterGoals,
  r.attendance_summary AS attendanceSummary, r.status,
  r.review_note AS reviewNote, r.reviewed_at AS reviewedAt,
  ru.full_name AS reviewedByName, r.published_at AS publishedAt,
  r.published_by_user_id AS publishedByUserId,
  pu.full_name AS publishedByName,
  r.created_at AS createdAt, r.updated_at AS updatedAt,
  (SELECT COUNT(*) FROM report_card_grades g WHERE g.report_id = r.id) AS gradeCount,
  (SELECT COALESCE(MAX(v.revision_no), 0)
     FROM report_card_revisions v WHERE v.report_id = r.id) AS revisionNo`;

const reportJoins = `
  JOIN students s ON s.id = r.student_id
  LEFT JOIN teachers t ON t.id = r.teacher_id
  LEFT JOIN users tu ON tu.id = t.user_id
  LEFT JOIN users ru ON ru.id = r.reviewed_by_user_id
  LEFT JOIN users pu ON pu.id = r.published_by_user_id`;

export const adminReportStatuses = [
  "submitted",
  "returned",
  "draft",
  "published",
] as const;

export function listAdminReports(
  options: { status?: string; limit?: number } = {},
): AdminReportRow[] {
  const params: (string | number)[] = [];
  let filter = "";
  if (
    options.status &&
    (adminReportStatuses as readonly string[]).includes(options.status)
  ) {
    filter = " WHERE r.status = ?";
    params.push(options.status);
  }
  params.push(options.limit ?? 120);
  return all<AdminReportRow>(
    `SELECT ${reportColumns}
       FROM progress_reports r${reportJoins}${filter}
      ORDER BY CASE r.status
                 WHEN 'submitted' THEN 0 WHEN 'returned' THEN 1
                 WHEN 'draft' THEN 2 ELSE 3 END,
               COALESCE(r.updated_at, r.created_at) DESC
      LIMIT ?`,
    ...params,
  );
}

export function adminReport(reportId: string): AdminReportRow | undefined {
  return one<AdminReportRow>(
    `SELECT ${reportColumns}
       FROM progress_reports r${reportJoins}
      WHERE r.id = ?`,
    reportId,
  );
}

export function adminReportCounts(): {
  submitted: number;
  returned: number;
  draft: number;
  published: number;
} {
  const rows = all<{ status: string; n: number }>(
    "SELECT status, COUNT(*) AS n FROM progress_reports GROUP BY status",
  );
  const get = (status: string) => rows.find((row) => row.status === status)?.n ?? 0;
  return {
    submitted: get("submitted"),
    returned: get("returned"),
    draft: get("draft"),
    published: get("published"),
  };
}

export type AdminRevisionRow = {
  id: string;
  revisionNo: number;
  note: string | null;
  snapshot: string;
  createdAt: string;
  createdByName: string | null;
};

export function adminReportRevisions(reportId: string): AdminRevisionRow[] {
  return all<AdminRevisionRow>(
    `SELECT v.id, v.revision_no AS revisionNo, v.note, v.snapshot,
            v.created_at AS createdAt, u.full_name AS createdByName
       FROM report_card_revisions v
       LEFT JOIN users u ON u.id = v.created_by_user_id
      WHERE v.report_id = ?
      ORDER BY v.revision_no DESC`,
    reportId,
  );
}

export type RevisionSnapshot = {
  version: number | null;
  summary: string | null;
  status: string | null;
  reviewNote: string | null;
  priorReviewNote: string | null;
  publishedAt: string | null;
  grades: { category: string; grade: string; comment: string | null }[];
};

/** A snapshot is JSON written by the server; a malformed one is simply hidden. */
export function parseRevisionSnapshot(raw: string): RevisionSnapshot | null {
  try {
    const parsed = JSON.parse(raw) as {
      snapshot_version?: number | null;
      report?: Record<string, string | null> | null;
      grades?: { category: string; grade: string; comment: string | null }[];
      prior_review?: { note?: string | null } | null;
    };
    if (!parsed || typeof parsed !== "object") return null;
    return {
      version: parsed.snapshot_version ?? null,
      summary: parsed.report?.summary ?? null,
      status: parsed.report?.status ?? null,
      reviewNote: parsed.report?.review_note ?? null,
      priorReviewNote: parsed.prior_review?.note ?? null,
      publishedAt: parsed.report?.published_at ?? null,
      grades: Array.isArray(parsed.grades) ? parsed.grades : [],
    };
  } catch {
    return null;
  }
}

type Failure = { error: string };
type Success = { ok: true; revisionNo: number | null; teacherName: string | null };

/**
 * Returns a submitted report to its teacher with the reviewer's note.
 *
 * Only a report that is currently awaiting review can be returned, and the
 * note is required: a return with nothing to act on would be unusable. The
 * write is transactional so the status change, the audit event and the review
 * history never disagree.
 */
export function returnReport(input: {
  actorUserId: string;
  reportId: string;
  note: string;
}): Success | Failure {
  const note = input.note.trim();
  if (note.length < 5 || note.length > 2000) return { error: "note" };

  const report = adminReport(input.reportId);
  if (!report) return { error: "report" };
  if (report.status !== "submitted") return { error: "status" };

  const now = new Date().toISOString();

  const outcome = transaction(() => {
    const changed = run(
      `UPDATE progress_reports
          SET status = 'returned', review_note = ?, reviewed_by_user_id = ?,
              reviewed_at = ?, updated_at = ?
        WHERE id = ? AND status = 'submitted'`,
      note,
      input.actorUserId,
      now,
      now,
      report.id,
    );
    if (Number(changed.changes) === 0) return { error: "status" } as Failure;

    recordReportReviewEvent({
      reportId: report.id,
      action: "returned",
      note,
      revisionNo: report.revisionNo > 0 ? report.revisionNo : null,
      actorUserId: input.actorUserId,
      createdAt: now,
    });

    recordAudit({
      actorUserId: input.actorUserId,
      action: "report.return",
      entity: "progress_reports",
      entityId: report.id,
      detail: `${report.periodLabel} returned to teacher`,
    });

    return {
      ok: true,
      revisionNo: report.revisionNo > 0 ? report.revisionNo : null,
      teacherName: report.teacherName,
    } as Success;
  });

  return outcome;
}

/** Thrown inside a transaction so a lost race rolls the whole write back. */
class ReportStateConflict extends Error {}

/**
 * Publishes a submitted report card.
 *
 * Eligibility is the database state, not the button: the conditional UPDATE
 * only succeeds from `submitted`, so a second submission of the same form, a
 * stale page or a concurrent admin cannot publish twice. Publication records
 * the admin and the timestamp, appends an immutable publication event, and
 * notifies the student and every linked parent in the portal.
 */
export function publishReport(input: {
  actorUserId: string;
  reportId: string;
  confirmed: boolean;
}):
  | { ok: true; revisionNo: number; notified: number }
  | Failure {
  if (!input.confirmed) return { error: "confirm" };

  const report = adminReport(input.reportId);
  if (!report) return { error: "report" };
  if (report.status !== "submitted") return { error: "status" };

  const now = new Date().toISOString();

  try {
    return transaction(() => {
      const changed = run(
        `UPDATE progress_reports
            SET status = 'published', published_at = ?, published_by_user_id = ?,
                updated_at = ?
          WHERE id = ? AND status = 'submitted'`,
        now,
        input.actorUserId,
        now,
        report.id,
      );
      if (Number(changed.changes) === 0) throw new ReportStateConflict();

      // Normally the teacher's submission already snapshotted this version. A
      // report submitted before snapshots existed gets one now, taken from the
      // exact content being published, so nothing is ever published unsaved.
      let revisionNo = latestRevisionNo(report.id);
      if (revisionNo === 0) {
        revisionNo = appendRevision({
          reportId: report.id,
          actorUserId: input.actorUserId,
          note: "Snapshot taken when the academy published this report",
          nextState: {
            status: "published",
            published_at: now,
            published_by_user_id: input.actorUserId,
          },
          createdAt: now,
        });
      }

      recordReportPublicationEvent({
        reportId: report.id,
        action: "published",
        revisionNo,
        actorUserId: input.actorUserId,
        createdAt: now,
      });

      const notified = notifyReportPublished({
        studentId: report.studentId,
        reportId: report.id,
        periodLabel: report.periodLabel,
        revisionNo,
        publishedAt: now,
      });

      recordAudit({
        actorUserId: input.actorUserId,
        action: "report.publish",
        entity: "progress_reports",
        entityId: report.id,
        detail: `${report.periodLabel} published (revision ${revisionNo})`,
      });

      return { ok: true, revisionNo, notified } as const;
    });
  } catch (error) {
    if (error instanceof ReportStateConflict) return { error: "status" };
    throw error;
  }
}

/**
 * Recalls a published card for correction.
 *
 * The card leaves the Student & Parent Portal immediately and reopens for the
 * teacher with the reviewer's note. Resubmitting adds a new revision; the
 * version that was published is snapshotted first when it was never captured,
 * and the publication itself stays in report_publication_events.
 */
export function recallReport(input: {
  actorUserId: string;
  reportId: string;
  note: string;
}): { ok: true; revisionNo: number | null } | Failure {
  const note = input.note.trim();
  if (note.length < 5 || note.length > 2000) return { error: "note" };

  const report = adminReport(input.reportId);
  if (!report) return { error: "report" };
  if (report.status !== "published") return { error: "status" };

  const now = new Date().toISOString();

  try {
    return transaction(() => {
      let revisionNo = latestRevisionNo(report.id);
      if (revisionNo === 0) {
        revisionNo = appendRevision({
          reportId: report.id,
          actorUserId: input.actorUserId,
          note: "Published version preserved when the academy recalled it",
          nextState: { status: "published" },
          createdAt: now,
        });
      }

      const changed = run(
        `UPDATE progress_reports
            SET status = 'returned', review_note = ?, reviewed_by_user_id = ?,
                reviewed_at = ?, published_at = NULL,
                published_by_user_id = NULL, updated_at = ?
          WHERE id = ? AND status = 'published'`,
        note,
        input.actorUserId,
        now,
        now,
        report.id,
      );
      if (Number(changed.changes) === 0) throw new ReportStateConflict();

      recordReportReviewEvent({
        reportId: report.id,
        action: "returned",
        note,
        revisionNo: revisionNo > 0 ? revisionNo : null,
        actorUserId: input.actorUserId,
        createdAt: now,
      });

      recordReportPublicationEvent({
        reportId: report.id,
        action: "recalled",
        revisionNo: revisionNo > 0 ? revisionNo : null,
        note,
        actorUserId: input.actorUserId,
        createdAt: now,
      });

      // The family's alert linked to a card that is now offline.
      clearReportPublishedNotifications(report.id);

      recordAudit({
        actorUserId: input.actorUserId,
        action: "report.recall",
        entity: "progress_reports",
        entityId: report.id,
        detail: `${report.periodLabel} recalled for correction`,
      });

      return {
        ok: true,
        revisionNo: revisionNo > 0 ? revisionNo : null,
      } as const;
    });
  } catch (error) {
    if (error instanceof ReportStateConflict) return { error: "status" };
    throw error;
  }
}
