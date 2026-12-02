import { randomUUID } from "node:crypto";
import { all, run } from "@/lib/db";
import type { Role } from "@/lib/auth";
import { formatShortDate } from "@/lib/format";

/**
 * Portal notifications.
 *
 * Records are materialised from real academy data rather than invented. The
 * UNIQUE(user_id, kind, entity, entity_id) constraint on `notifications` plus
 * ON CONFLICT DO NOTHING makes the sync idempotent, so the same homework,
 * video, report or fee can never produce a second notification.
 */

const DAY = 24 * 60 * 60 * 1000;

export type NotificationRow = {
  id: string;
  kind: string;
  title: string;
  body: string | null;
  href: string | null;
  readAt: string | null;
  createdAt: string;
};

function insert(
  userId: string,
  kind: string,
  entity: string,
  entityId: string,
  title: string,
  body: string | null,
  href: string | null,
  createdAt: string,
): void {
  run(
    `INSERT INTO notifications (id, user_id, kind, entity, entity_id, title, body, href, read_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?)
     ON CONFLICT(user_id, kind, entity, entity_id) DO NOTHING`,
    randomUUID(),
    userId,
    kind,
    entity,
    entityId,
    title,
    body,
    href,
    createdAt,
  );
}

export function syncNotifications(
  userId: string,
  role: Role,
  studentIds: string[],
): void {
  if (studentIds.length === 0) return;

  const now = new Date();
  const since = new Date(now.getTime() - 30 * DAY).toISOString();
  const soon = new Date(now.getTime() + 3 * DAY).toISOString();
  const horizon = new Date(now.getTime() + 14 * DAY).toISOString();
  const nowIso = now.toISOString();

  for (const studentId of studentIds) {
    /* Homework assigned or still open */
    const homework = all<{ id: string; title: string; dueAt: string; createdAt: string }>(
      `SELECT ha.id, h.title, ha.due_at AS dueAt, h.created_at AS createdAt
         FROM homework_assignments ha
         JOIN homework h ON h.id = ha.homework_id
        WHERE ha.student_id = ? AND h.status = 'published'
          AND ha.status = 'assigned' AND ha.due_at >= ?
        ORDER BY ha.due_at`,
      studentId,
      since,
    );

    for (const row of homework) {
      insert(
        userId,
        "homework",
        "homework_assignment",
        row.id,
        `New homework: ${row.title}`,
        `Due ${formatShortDate(row.dueAt)}`,
        `/portal/student/homework/${row.id}`,
        row.createdAt,
      );
      if (row.dueAt <= soon) {
        insert(
          userId,
          "homework_due",
          "homework_assignment",
          row.id,
          `Homework due soon: ${row.title}`,
          `Due ${formatShortDate(row.dueAt)}`,
          `/portal/student/homework/${row.id}`,
          nowIso,
        );
      }
    }

    /* New videos and resources the student is authorised to see */
    const library = all<{
      id: string;
      title: string;
      kind: string;
      createdAt: string;
    }>(
      `SELECT r.id, r.title, r.kind, r.created_at AS createdAt
         FROM resources r
        WHERE r.is_published = 1 AND r.archived_at IS NULL
          AND r.kind IN ('video', 'pdf', 'link')
          AND r.created_at >= ?
          AND (
            r.audience = 'all'
            OR (r.audience = 'student' AND r.student_id = ?)
            OR (r.audience = 'course' AND r.course_id IN (
                  SELECT course_id FROM enrollments WHERE student_id = ? AND status = 'active'))
          )
        ORDER BY r.created_at DESC`,
      since,
      studentId,
      studentId,
    );

    for (const row of library) {
      insert(
        userId,
        row.kind === "video" ? "video" : "resource",
        "resource",
        row.id,
        `${row.kind === "video" ? "New video" : "New resource"}: ${row.title}`,
        null,
        row.kind === "video" ? "/portal/student/videos" : "/portal/student/resources",
        row.createdAt,
      );
    }

    /* Published report cards */
    const reports = all<{ id: string; periodLabel: string; publishedAt: string }>(
      `SELECT id, period_label AS periodLabel, published_at AS publishedAt
         FROM progress_reports
        WHERE student_id = ? AND status = 'published' AND published_at >= ?`,
      studentId,
      since,
    );

    for (const row of reports) {
      insert(
        userId,
        "report",
        "progress_report",
        row.id,
        `Report card published: ${row.periodLabel}`,
        role === "parent"
          ? "Your child's latest report card is available to view."
          : "Your latest report card is available to view.",
        `/portal/student/reports/${row.id}`,
        row.publishedAt,
      );
    }

    /* Schedule changes: rescheduled or extra classes in the next fortnight */
    const schedule = all<{
      id: string;
      startsAt: string;
      topic: string | null;
      sessionType: string;
    }>(
      `SELECT id, starts_at AS startsAt, topic, session_type AS sessionType
         FROM class_sessions
        WHERE student_id = ? AND status = 'scheduled'
          AND session_type IN ('reschedule', 'extra')
          AND starts_at >= ? AND starts_at < ?`,
      studentId,
      nowIso,
      horizon,
    );

    for (const row of schedule) {
      insert(
        userId,
        "schedule",
        "class_session",
        row.id,
        row.sessionType === "extra" ? "Extra class scheduled" : "Class rescheduled",
        `${formatShortDate(row.startsAt)}${row.topic ? ` · ${row.topic}` : ""}`,
        "/portal/student/classes",
        row.startsAt,
      );
    }

    /* Fees: parents only — students do not receive financial information */
    if (role === "parent") {
      const fees = all<{
        id: string;
        invoiceNo: string;
        dueOn: string;
        amountPaise: number;
        paidPaise: number;
      }>(
        `SELECT id, invoice_no AS invoiceNo, due_on AS dueOn,
                amount_paise AS amountPaise, paid_paise AS paidPaise
           FROM fees
          WHERE student_id = ? AND voided_at IS NULL
            AND amount_paise > paid_paise AND due_on <= ?`,
        studentId,
        new Date(now.getTime() + 14 * DAY).toISOString().slice(0, 10),
      );

      for (const row of fees) {
        insert(
          userId,
          "fee_due",
          "fee",
          row.id,
          `Fee due: ${row.invoiceNo}`,
          `Due ${formatShortDate(row.dueOn)}`,
          "/portal/student/fees",
          now.toISOString(),
        );
      }
    }
  }
}

/**
 * Notifies the student and every linked parent when the academy publishes a
 * report card. Only these accounts are written to; the entity key is the
 * report, so a republication refreshes the same notification instead of
 * creating a second one.
 */
export function notifyReportPublished(input: {
  studentId: string;
  reportId: string;
  periodLabel: string;
  revisionNo: number;
  publishedAt: string;
}): number {
  const recipients = all<{ userId: string; role: string }>(
    `SELECT u.id AS userId, u.role
       FROM students s
       JOIN users u ON u.id = s.login_user_id
      WHERE s.id = ?
     UNION ALL
     SELECT u.id AS userId, u.role
       FROM student_parents sp
       JOIN users u ON u.id = sp.user_id
      WHERE sp.student_id = ?`,
    input.studentId,
    input.studentId,
  );

  const seen = new Set<string>();
  let notified = 0;
  for (const recipient of recipients) {
    if (seen.has(recipient.userId)) continue;
    seen.add(recipient.userId);

    const body =
      recipient.role === "parent"
        ? input.revisionNo > 1
          ? `Revision ${input.revisionNo} of your child's report card is available to view.`
          : "Your child's latest report card is available to view."
        : input.revisionNo > 1
          ? `Revision ${input.revisionNo} of your report card is available to view.`
          : "Your latest report card is available to view.";

    run(
      `INSERT INTO notifications
         (id, user_id, kind, entity, entity_id, title, body, href, read_at, created_at)
       VALUES (?, ?, 'report', 'progress_report', ?, ?, ?, ?, NULL, ?)
       ON CONFLICT(user_id, kind, entity, entity_id) DO UPDATE SET
         title = excluded.title, body = excluded.body, href = excluded.href,
         read_at = NULL, created_at = excluded.created_at`,
      randomUUID(),
      recipient.userId,
      input.reportId,
      `Report card published: ${input.periodLabel}`,
      body,
      `/portal/student/reports/${input.reportId}`,
      input.publishedAt,
    );
    notified += 1;
  }
  return notified;
}

/**
 * Removes the family's alert for a card the academy has taken offline, so a
 * recall never leaves the student or a parent with a link to a closed report.
 * Republishing writes the notification again through notifyReportPublished.
 */
export function clearReportPublishedNotifications(reportId: string): void {
  run(
    `DELETE FROM notifications
      WHERE kind = 'report' AND entity = 'progress_report' AND entity_id = ?`,
    reportId,
  );
}

/**
 * One notification per recipient per announcement. Editing or republishing an
 * announcement refreshes the same row instead of creating a second alert.
 */
export function upsertAnnouncementNotification(input: {
  userId: string;
  announcementId: string;
  title: string;
  body: string | null;
  href: string;
  pinned: boolean;
  createdAt: string;
}): void {
  run(
    `INSERT INTO notifications
       (id, user_id, kind, entity, entity_id, title, body, href, read_at, created_at)
     VALUES (?, ?, 'announcement', 'announcement', ?, ?, ?, ?, NULL, ?)
     ON CONFLICT(user_id, kind, entity, entity_id) DO UPDATE SET
       title = excluded.title, body = excluded.body, href = excluded.href,
       read_at = NULL, created_at = excluded.created_at`,
    randomUUID(),
    input.userId,
    input.announcementId,
    `${input.pinned ? "Pinned · " : ""}${input.title}`,
    input.body,
    input.href,
    input.createdAt,
  );
}

/** Removes every alert for an announcement that is no longer published. */
export function clearAnnouncementNotifications(announcementId: string): void {
  run(
    `DELETE FROM notifications
      WHERE kind = 'announcement' AND entity = 'announcement' AND entity_id = ?`,
    announcementId,
  );
}

/** Removes library alerts for an item an Admin has taken offline. */
export function clearLibraryNotifications(resourceId: string): void {
  run(
    `DELETE FROM notifications
      WHERE entity = 'resource' AND entity_id = ? AND kind IN ('video', 'resource')`,
    resourceId,
  );
}

export function listNotifications(userId: string, limit = 8): NotificationRow[] {
  return all<NotificationRow>(
    `SELECT id, kind, title, body, href, read_at AS readAt, created_at AS createdAt
       FROM notifications
      WHERE user_id = ?
      ORDER BY (read_at IS NULL) DESC, created_at DESC
      LIMIT ?`,
    userId,
    limit,
  );
}

export function unreadNotificationCount(userId: string): number {
  return (
    all<{ n: number }>(
      "SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND read_at IS NULL",
      userId,
    )[0]?.n ?? 0
  );
}

export function markNotificationsRead(userId: string): void {
  run(
    "UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL",
    new Date().toISOString(),
    userId,
  );
}
