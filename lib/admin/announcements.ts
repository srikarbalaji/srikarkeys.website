import { randomUUID } from "node:crypto";
import { all, one, run } from "@/lib/db";
import { recordAudit } from "@/lib/portal/audit";
import {
  clearAnnouncementNotifications,
  upsertAnnouncementNotification,
} from "@/lib/portal/notifications";

/**
 * Admin announcements.
 *
 * Audiences are resolved in SQL from real academy relationships (student
 * logins, parent links, active enrollments). Publishing materialises one
 * notification per recipient through the existing notifications table, and
 * unpublishing or archiving removes them, so no dead notice is left behind.
 * There is no scheduler in this application, so a notice is either a draft or
 * published immediately; scheduled delivery is deliberately not offered.
 */

export const announcementAudiences = [
  { value: "all", label: "Everyone", hint: "All students, their parents and all teachers." },
  { value: "students", label: "All students", hint: "Every student account, plus their linked parents." },
  { value: "parents", label: "All parents", hint: "Parent and guardian accounts only." },
  { value: "teachers", label: "All teachers", hint: "Teacher accounts only." },
  { value: "student", label: "One student", hint: "One student and their linked parents." },
  { value: "course", label: "One course group", hint: "Students actively enrolled in a course, plus their parents." },
] as const;

export const announcementAudienceLabels: Record<string, string> = {
  all: "Everyone",
  students: "All students",
  parents: "All parents",
  teachers: "All teachers",
  student: "One student",
  course: "Course group",
};

const audiencedValues = announcementAudiences.map((entry) => entry.value);

export type AnnouncementRow = {
  id: string;
  title: string;
  body: string;
  audience: string;
  status: string;
  pinned: number;
  studentId: string | null;
  studentName: string | null;
  courseId: string | null;
  courseTitle: string | null;
  authorName: string;
  publishedAt: string;
  expiresAt: string | null;
  updatedAt: string | null;
};

const selectColumns = `
  a.id, a.title, a.body, a.audience, a.status, a.pinned,
  a.student_id AS studentId, s.full_name AS studentName,
  a.course_id AS courseId, c.title AS courseTitle,
  u.full_name AS authorName, a.published_at AS publishedAt,
  a.expires_at AS expiresAt, a.updated_at AS updatedAt`;

const selectJoins = `
  FROM announcements a
  JOIN users u ON u.id = a.author_user_id
  LEFT JOIN students s ON s.id = a.student_id
  LEFT JOIN courses c ON c.id = a.course_id`;

export function listAnnouncements(
  options: { q?: string; status?: string; audience?: string; limit?: number } = {},
): AnnouncementRow[] {
  const params: (string | number)[] = [];
  let filter = "";
  if (options.q) {
    filter += " AND (lower(a.title) LIKE ? OR lower(a.body) LIKE ?)";
    const like = `%${options.q.toLowerCase()}%`;
    params.push(like, like);
  }
  if (options.status && ["draft", "published", "archived"].includes(options.status)) {
    filter += " AND a.status = ?";
    params.push(options.status);
  }
  if (options.audience && audiencedValues.includes(options.audience as never)) {
    filter += " AND a.audience = ?";
    params.push(options.audience);
  }
  params.push(options.limit ?? 200);
  return all<AnnouncementRow>(
    `SELECT ${selectColumns}${selectJoins}
      WHERE 1 = 1${filter}
      ORDER BY (a.status = 'archived'), a.pinned DESC, a.published_at DESC, a.rowid DESC
      LIMIT ?`,
    ...params,
  );
}

export function announcementRow(id: string): AnnouncementRow | undefined {
  return one<AnnouncementRow>(
    `SELECT ${selectColumns}${selectJoins} WHERE a.id = ?`,
    id,
  );
}

export function announcementCounts(): {
  total: number;
  published: number;
  draft: number;
  archived: number;
} {
  const row = one<{ total: number; published: number; draft: number; archived: number }>(
    `SELECT COUNT(*) AS total,
            COALESCE(SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END), 0) AS published,
            COALESCE(SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END), 0) AS draft,
            COALESCE(SUM(CASE WHEN status = 'archived' THEN 1 ELSE 0 END), 0) AS archived
       FROM announcements`,
  );
  return {
    total: row?.total ?? 0,
    published: row?.published ?? 0,
    draft: row?.draft ?? 0,
    archived: row?.archived ?? 0,
  };
}

/** Accounts that must receive this notice, resolved from the database. */
export function announcementRecipients(row: AnnouncementRow): { userId: string; role: string }[] {
  const studentScope = `
    SELECT s.id FROM students s WHERE 1 = 1`;
  const parentJoin = `
    SELECT sp.user_id AS userId, u2.role AS role
      FROM student_parents sp
      JOIN users u2 ON u2.id = sp.user_id`;

  let sql: string;
  switch (row.audience) {
    case "teachers":
      sql = "SELECT u.id AS userId, u.role AS role FROM users u WHERE u.role = 'teacher' AND u.deactivated_at IS NULL";
      break;
    case "parents":
      sql = `${parentJoin} WHERE u2.deactivated_at IS NULL`;
      break;
    case "students":
      sql = `SELECT u.id AS userId, u.role AS role
               FROM students s
               JOIN users u ON u.id = s.login_user_id
              WHERE u.deactivated_at IS NULL
              UNION
             ${parentJoin}
              JOIN students s ON s.id = sp.student_id
              WHERE u2.deactivated_at IS NULL`;
      break;
    case "student":
      sql = `SELECT u.id AS userId, u.role AS role
               FROM students s
               JOIN users u ON u.id = s.login_user_id
              WHERE s.id = ?
              UNION
             ${parentJoin}
              WHERE sp.student_id = ?`;
      break;
    case "course":
      sql = `${studentScope}
               JOIN enrollments e ON e.student_id = s.id AND e.status = 'active'
               JOIN users u ON u.id = s.login_user_id
              WHERE e.course_id = ?
              UNION
             ${parentJoin}
               JOIN enrollments e ON e.student_id = sp.student_id AND e.status = 'active'
              WHERE e.course_id = ?`;
      break;
    default:
      sql = `SELECT u.id AS userId, u.role AS role
               FROM students s
               JOIN users u ON u.id = s.login_user_id
              WHERE u.deactivated_at IS NULL
              UNION
             ${parentJoin}
              JOIN students s ON s.id = sp.student_id
              WHERE u2.deactivated_at IS NULL
              UNION
             SELECT u.id AS userId, u.role AS role
               FROM users u WHERE u.role = 'teacher' AND u.deactivated_at IS NULL`;
  }

  const params =
    row.audience === "student"
      ? [row.studentId, row.studentId]
      : row.audience === "course"
        ? [row.courseId, row.courseId]
        : [];

  return all<{ userId: string; role: string }>(sql, ...params).filter(
    (recipient) => recipient.userId,
  );
}

function deliver(row: AnnouncementRow): number {
  const recipients = announcementRecipients(row);
  const seen = new Set<string>();
  let delivered = 0;
  for (const recipient of recipients) {
    if (seen.has(recipient.userId)) continue;
    seen.add(recipient.userId);

    const href =
      recipient.role === "teacher"
        ? "/portal/teacher/announcements"
        : "/portal/student/announcements";

    upsertAnnouncementNotification({
      userId: recipient.userId,
      announcementId: row.id,
      title: row.title,
      body: row.body.length > 180 ? `${row.body.slice(0, 177)}…` : row.body,
      href,
      pinned: row.pinned === 1,
      createdAt: row.publishedAt,
    });
    delivered += 1;
  }
  return delivered;
}

export type SaveResult = { id: string } | { error: string };

export function saveAnnouncement(input: {
  actorUserId: string;
  id?: string;
  form: FormData;
}): SaveResult {
  const { form, actorUserId } = input;
  const existing = input.id ? announcementRow(input.id) : undefined;
  if (input.id && !existing) return { error: "not_found" };

  const title = String(form.get("title") ?? "").trim().slice(0, 160);
  if (title.length < 3) return { error: "invalid_title" };

  const body = String(form.get("body") ?? "").trim().slice(0, 6000);
  if (body.length < 5) return { error: "invalid_body" };

  const audience = String(form.get("audience") ?? "").trim();
  if (!audiencedValues.includes(audience as never)) return { error: "invalid_audience" };

  const studentId = audience === "student" ? String(form.get("student_id") ?? "").trim() : "";
  if (audience === "student") {
    if (!studentId || !one("SELECT id FROM students WHERE id = ?", studentId)) {
      return { error: "missing_student" };
    }
  }

  const courseId = audience === "course" ? String(form.get("course_id") ?? "").trim() : "";
  if (audience === "course") {
    if (!courseId || !one("SELECT id FROM courses WHERE id = ?", courseId)) {
      return { error: "missing_course" };
    }
  }

  const wantsPublished = String(form.get("status") ?? "draft") === "published";
  const pinned = form.get("pinned") ? 1 : 0;
  const expiresRaw = String(form.get("expires_at") ?? "").trim();
  const expiresAt = /^\d{4}-\d{2}-\d{2}$/.test(expiresRaw)
    ? `${expiresRaw}T23:59:59.000Z`
    : null;
  if (expiresRaw && !expiresAt) return { error: "invalid_expiry" };

  const now = new Date().toISOString();
  const status = wantsPublished ? "published" : "draft";

  if (existing) {
    run(
      `UPDATE announcements
          SET title = ?, body = ?, audience = ?, student_id = ?, course_id = ?,
              status = ?, pinned = ?, expires_at = ?, updated_at = ?,
              published_at = CASE WHEN ? = 'published' AND status <> 'published'
                                  THEN ? ELSE published_at END
        WHERE id = ?`,
      title,
      body,
      audience,
      audience === "student" ? studentId : null,
      audience === "course" ? courseId : null,
      status,
      pinned,
      expiresAt,
      now,
      status,
      now,
      existing.id,
    );

    const updated = announcementRow(existing.id)!;
    clearAnnouncementNotifications(updated.id);
    if (status === "published") deliver(updated);

    recordAudit({
      actorUserId,
      action: "announcement.update",
      entity: "announcements",
      entityId: updated.id,
      detail: `${updated.audience} · ${title}`,
    });
    return { id: updated.id };
  }

  const id = randomUUID();
  run(
    `INSERT INTO announcements
       (id, title, body, audience, author_user_id, published_at, status,
        expires_at, pinned, student_id, course_id, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    title,
    body,
    audience,
    actorUserId,
    now,
    status,
    expiresAt,
    pinned,
    audience === "student" ? studentId : null,
    audience === "course" ? courseId : null,
    now,
  );

  const created = announcementRow(id)!;
  if (status === "published") deliver(created);

  recordAudit({
    actorUserId,
    action: "announcement.create",
    entity: "announcements",
    entityId: id,
    detail: `${audience} · ${title}`,
  });
  return { id };
}

export type StatusResult =
  | { ok: true; notified: number }
  | { error: string };

export function setAnnouncementStatus(input: {
  actorUserId: string;
  id: string;
  action: "publish" | "unpublish" | "archive";
}): StatusResult {
  const row = announcementRow(input.id);
  if (!row) return { error: "not_found" };
  if (row.status === "archived" && input.action !== "archive") {
    return { error: "archived" };
  }

  const now = new Date().toISOString();
  let notified = 0;

  if (input.action === "publish") {
    run(
      `UPDATE announcements
          SET status = 'published', published_at = ?, updated_at = ?
        WHERE id = ?`,
      now,
      now,
      row.id,
    );
  } else if (input.action === "unpublish") {
    run(
      "UPDATE announcements SET status = 'draft', updated_at = ? WHERE id = ?",
      now,
      row.id,
    );
    clearAnnouncementNotifications(row.id);
  } else {
    run(
      "UPDATE announcements SET status = 'archived', updated_at = ? WHERE id = ?",
      now,
      row.id,
    );
    clearAnnouncementNotifications(row.id);
  }

  const updated = announcementRow(row.id)!;
  if (input.action === "publish") {
    clearAnnouncementNotifications(row.id);
    notified = deliver(updated);
  }

  recordAudit({
    actorUserId: input.actorUserId,
    action: `announcement.${input.action}`,
    entity: "announcements",
    entityId: row.id,
    detail: `${row.audience} · ${row.title}`,
  });
  return { ok: true, notified };
}
