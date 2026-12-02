import { randomUUID } from "node:crypto";
import { all, one, run } from "@/lib/db";
import { recordAudit } from "@/lib/portal/audit";

/**
 * Read and write queries for Admin attendance oversight.
 *
 * Attendance lives on the class session it belongs to: one row per
 * (session, student), enforced by the schema's UNIQUE constraint. Admins read
 * every class in the academy and may correct a mark, but the record shape and
 * the historical rules are the same ones the Teacher Portal writes, so the
 * student and parent attendance history never has to special-case an admin
 * correction.
 */

export const ATTENDANCE_STATUSES = ["present", "late", "absent", "excused"] as const;

export type AdminAttendanceRow = {
  sessionId: string;
  startsAt: string;
  endsAt: string;
  topic: string | null;
  sessionStatus: string;
  sessionType: string;
  location: string;
  courseId: string;
  courseTitle: string;
  teacherId: string;
  teacherName: string;
  studentId: string;
  studentName: string;
  attendanceId: string | null;
  attendanceStatus: string | null;
  note: string | null;
  markedAt: string | null;
  markedBy: string | null;
  updatedAt: string | null;
};

const attendanceColumns = `
  cs.id AS sessionId, cs.starts_at AS startsAt, cs.ends_at AS endsAt,
  cs.topic, cs.status AS sessionStatus, cs.session_type AS sessionType,
  cs.location, cs.course_id AS courseId, c.title AS courseTitle,
  cs.teacher_id AS teacherId, tu.full_name AS teacherName,
  cs.student_id AS studentId, s.full_name AS studentName,
  a.id AS attendanceId, a.status AS attendanceStatus, a.note,
  a.marked_at AS markedAt,
  mu.full_name AS markedBy, a.updated_at AS updatedAt`;

const attendanceJoins = `
  FROM class_sessions cs
  JOIN courses c ON c.id = cs.course_id
  JOIN teachers t ON t.id = cs.teacher_id
  JOIN users tu ON tu.id = t.user_id
  JOIN students s ON s.id = cs.student_id
  LEFT JOIN attendance a
    ON a.session_id = cs.id AND a.student_id = cs.student_id
  LEFT JOIN users mu ON mu.id = COALESCE(a.updated_by_user_id, a.marked_by)`;

export type AttendanceFilters = {
  q?: string;
  teacherId?: string;
  courseId?: string;
  /** An attendance status, or "pending" for a past class with no mark. */
  status?: string;
  from?: string;
  to?: string;
};

function istDateStartIso(date: string): string {
  return new Date(`${date}T00:00:00+05:30`).toISOString();
}

function validDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function listAdminAttendance(
  options: AttendanceFilters = {},
): AdminAttendanceRow[] {
  const params: (string | number)[] = [];
  let filter = "";

  if (options.q) {
    filter +=
      " AND (lower(s.full_name) LIKE ? OR lower(tu.full_name) LIKE ? OR lower(c.title) LIKE ? OR lower(coalesce(cs.topic,'')) LIKE ?)";
    const like = `%${options.q.toLowerCase()}%`;
    params.push(like, like, like, like);
  }
  if (options.teacherId) {
    filter += " AND cs.teacher_id = ?";
    params.push(options.teacherId);
  }
  if (options.courseId) {
    filter += " AND cs.course_id = ?";
    params.push(options.courseId);
  }
  if (options.status === "pending") {
    filter += " AND a.id IS NULL AND cs.status <> 'cancelled' AND cs.ends_at < ?";
    params.push(new Date().toISOString());
  } else if (
    options.status &&
    (ATTENDANCE_STATUSES as readonly string[]).includes(options.status)
  ) {
    filter += " AND a.status = ?";
    params.push(options.status);
  }
  if (options.from && validDate(options.from)) {
    filter += " AND cs.starts_at >= ?";
    params.push(istDateStartIso(options.from));
  }
  if (options.to && validDate(options.to)) {
    filter += " AND cs.starts_at < ?";
    params.push(
      new Date(
        new Date(`${options.to}T00:00:00+05:30`).getTime() + 86_400_000,
      ).toISOString(),
    );
  }

  return all<AdminAttendanceRow>(
    `SELECT ${attendanceColumns} ${attendanceJoins}
      WHERE 1 = 1${filter}
      ORDER BY cs.starts_at DESC
      LIMIT 400`,
    ...params,
  );
}

export function adminAttendanceSession(
  sessionId: string,
): AdminAttendanceRow | undefined {
  return one<AdminAttendanceRow>(
    `SELECT ${attendanceColumns} ${attendanceJoins} WHERE cs.id = ?`,
    sessionId,
  );
}

export function adminAttendanceCounts(): {
  marked: number;
  pending: number;
  attended: number;
  absent: number;
  rate: number | null;
} {
  const row = one<{
    marked: number;
    pending: number;
    attended: number;
    absent: number;
  }>(
    `SELECT COUNT(a.id) AS marked,
            COALESCE(SUM(CASE WHEN a.id IS NULL AND cs.status <> 'cancelled'
                               AND cs.ends_at < ? THEN 1 ELSE 0 END), 0) AS pending,
            COALESCE(SUM(CASE WHEN a.status IN ('present', 'late') THEN 1 ELSE 0 END), 0) AS attended,
            COALESCE(SUM(CASE WHEN a.status = 'absent' THEN 1 ELSE 0 END), 0) AS absent
       FROM class_sessions cs
       LEFT JOIN attendance a
         ON a.session_id = cs.id AND a.student_id = cs.student_id`,
    new Date().toISOString(),
  );
  const marked = row?.marked ?? 0;
  const attended = row?.attended ?? 0;
  return {
    marked,
    pending: row?.pending ?? 0,
    attended,
    absent: row?.absent ?? 0,
    rate: marked === 0 ? null : Math.round((attended / marked) * 100),
  };
}

export type AttendanceTeacherOption = { id: string; name: string };
export type AttendanceCourseOption = { id: string; title: string };

export function attendanceFilterOptions(): {
  teachers: AttendanceTeacherOption[];
  courses: AttendanceCourseOption[];
} {
  return {
    teachers: all<AttendanceTeacherOption>(
      `SELECT t.id, u.full_name AS name
         FROM teachers t JOIN users u ON u.id = t.user_id
        WHERE u.deactivated_at IS NULL
        ORDER BY u.full_name`,
    ),
    courses: all<AttendanceCourseOption>(
      "SELECT id, title FROM courses ORDER BY is_active DESC, sort_order, title",
    ),
  };
}

/* ------------------------------------------------------------------ */
/* Write                                                               */
/* ------------------------------------------------------------------ */

type SaveResult =
  | { ok: true; corrected: boolean }
  | { ok: false; error: string };

/**
 * Marks or corrects attendance for any class in the academy.
 *
 * The class, its student and its cancellation state are re-read here; a
 * future class cannot be marked and a cancelled class is never marked. The
 * previous status is kept in the audit log before the row is updated.
 */
export function markAttendanceAsAdmin(input: {
  actorUserId: string;
  sessionId: string;
  status: string;
  note: string;
}): SaveResult {
  if (
    !(ATTENDANCE_STATUSES as readonly string[]).includes(input.status)
  ) {
    return { ok: false, error: "attendance_status" };
  }

  const note = input.note.trim().slice(0, 500);
  if (input.note.trim().length > 500) {
    return { ok: false, error: "attendance_note" };
  }

  const session = one<{
    id: string;
    student_id: string;
    status: string;
    starts_at: string;
    ends_at: string;
  }>(
    `SELECT id, student_id, status, starts_at, ends_at
       FROM class_sessions WHERE id = ?`,
    input.sessionId,
  );
  if (!session) return { ok: false, error: "not_found" };
  if (session.status === "cancelled") return { ok: false, error: "attendance_cancelled" };
  if (new Date(session.starts_at).getTime() > Date.now()) {
    return { ok: false, error: "attendance_future" };
  }

  const existing = one<{ id: string; status: string }>(
    "SELECT id, status FROM attendance WHERE session_id = ? AND student_id = ?",
    session.id,
    session.student_id,
  );
  const now = new Date().toISOString();

  try {
    if (existing) {
      run(
        `UPDATE attendance
            SET status = ?, note = ?, updated_at = ?, updated_by_user_id = ?
          WHERE id = ?`,
        input.status,
        note || null,
        now,
        input.actorUserId,
        existing.id,
      );
      recordAudit({
        actorUserId: input.actorUserId,
        action: "attendance.admin_correct",
        entity: "attendance",
        entityId: existing.id,
        detail: `${existing.status} → ${input.status}`,
      });
      return { ok: true, corrected: true };
    }

    const id = randomUUID();
    run(
      `INSERT INTO attendance
         (id, session_id, student_id, status, note, marked_by, marked_at,
          updated_at, updated_by_user_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      session.id,
      session.student_id,
      input.status,
      note || null,
      input.actorUserId,
      now,
      now,
      input.actorUserId,
    );
    recordAudit({
      actorUserId: input.actorUserId,
      action: "attendance.admin_mark",
      entity: "attendance",
      entityId: id,
      detail: input.status,
    });
    return { ok: true, corrected: false };
  } catch (error) {
    // The UNIQUE(session_id, student_id) constraint is the last guard against
    // a duplicate created between the read above and this insert.
    console.error(
      "[admin] attendance save failed:",
      error instanceof Error ? error.name : "unknown error",
    );
    return { ok: false, error: "server" };
  }
}
