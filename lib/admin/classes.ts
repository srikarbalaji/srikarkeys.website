import { randomUUID } from "node:crypto";
import { all, one, run } from "@/lib/db";
import { recordAudit } from "@/lib/portal/audit";
import { validateMeetingUrl } from "@/lib/portal/meeting";

/**
 * Read and write queries for Admin class-session management.
 *
 * Class sessions are read by the teacher timetable and the student/parent
 * class pages, so inserts and updates here keep exactly the same shape and
 * timezone convention (ISO UTC in the database, IST in the interface).
 * Attendance rows are never written or deleted from this module.
 */

export type AdminSessionRow = {
  id: string;
  startsAt: string;
  endsAt: string;
  topic: string | null;
  status: string;
  sessionType: string;
  location: string;
  meetingUrl: string | null;
  meetingProvider: string | null;
  notesForStudent: string | null;
  cancellationReason: string | null;
  courseId: string;
  courseTitle: string;
  teacherId: string;
  teacherName: string;
  studentId: string;
  studentName: string;
  attendanceCount: number;
  createdAt: string | null;
  updatedAt: string | null;
};

const sessionColumns = `
  cs.id, cs.starts_at AS startsAt, cs.ends_at AS endsAt, cs.topic, cs.status,
  cs.session_type AS sessionType, cs.location, cs.meeting_url AS meetingUrl,
  cs.meeting_provider AS meetingProvider,
  cs.notes_for_student AS notesForStudent,
  cs.cancellation_reason AS cancellationReason,
  cs.course_id AS courseId, c.title AS courseTitle,
  cs.teacher_id AS teacherId, tu.full_name AS teacherName,
  cs.student_id AS studentId, s.full_name AS studentName,
  (SELECT COUNT(*) FROM attendance a WHERE a.session_id = cs.id) AS attendanceCount,
  cs.created_at AS createdAt, cs.updated_at AS updatedAt`;

const sessionJoins = `
  FROM class_sessions cs
  JOIN courses c ON c.id = cs.course_id
  JOIN teachers t ON t.id = cs.teacher_id
  JOIN users tu ON tu.id = t.user_id
  JOIN students s ON s.id = cs.student_id`;

export const SESSION_STATUSES = [
  "scheduled",
  "completed",
  "cancelled",
  "rescheduled",
  "missed",
] as const;

export const SESSION_TYPES = ["regular", "extra", "reschedule", "trial"] as const;

export function istDateStartIso(date: string): string {
  return new Date(`${date}T00:00:00+05:30`).toISOString();
}

/** Date and time as an administrator sees them (IST, fixed offset). */
export function istDateAndTime(iso: string): { date: string; time: string } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  const hour = get("hour") === "24" ? "00" : get("hour");
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    time: `${hour}:${get("minute")}`,
  };
}

function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function validTime(value: string): boolean {
  if (!/^\d{2}:\d{2}$/.test(value)) return false;
  const [hours, minutes] = value.split(":").map(Number);
  return hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59;
}

export function listAdminSessions(
  options: {
    q?: string;
    teacherId?: string;
    courseId?: string;
    status?: string;
    from?: string;
    to?: string;
  } = {},
): AdminSessionRow[] {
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
  if (options.status && (SESSION_STATUSES as readonly string[]).includes(options.status)) {
    filter += " AND cs.status = ?";
    params.push(options.status);
  }
  if (options.from && validDate(options.from)) {
    filter += " AND cs.starts_at >= ?";
    params.push(istDateStartIso(options.from));
  }
  if (options.to && validDate(options.to)) {
    filter += " AND cs.starts_at < ?";
    params.push(
      new Date(new Date(`${options.to}T00:00:00+05:30`).getTime() + 86_400_000).toISOString(),
    );
  }

  return all<AdminSessionRow>(
    `SELECT ${sessionColumns} ${sessionJoins}
      WHERE 1 = 1${filter}
      ORDER BY cs.starts_at DESC
      LIMIT 400`,
    ...params,
  );
}

export function adminSession(sessionId: string): AdminSessionRow | undefined {
  return one<AdminSessionRow>(
    `SELECT ${sessionColumns} ${sessionJoins} WHERE cs.id = ?`,
    sessionId,
  );
}

export type SessionAttendance = {
  id: string;
  studentId: string;
  studentName: string;
  status: string;
  note: string | null;
  markedAt: string;
  markedBy: string;
};

export function sessionAttendance(sessionId: string): SessionAttendance[] {
  return all<SessionAttendance>(
    `SELECT a.id, a.student_id AS studentId, s.full_name AS studentName,
            a.status, a.note, a.marked_at AS markedAt,
            coalesce(mu.full_name, 'Unknown') AS markedBy
       FROM attendance a
       JOIN students s ON s.id = a.student_id
       LEFT JOIN users mu ON mu.id = COALESCE(a.updated_by_user_id, a.marked_by)
      WHERE a.session_id = ?
      ORDER BY s.full_name`,
    sessionId,
  );
}

export type ClassFormOptions = {
  courses: { id: string; title: string; level: string; isActive: number }[];
  students: { id: string; fullName: string; programme: string; status: string }[];
  teachers: { id: string; name: string }[];
};

export function classFormOptions(): ClassFormOptions {
  return {
    courses: all<{ id: string; title: string; level: string; isActive: number }>(
      "SELECT id, title, level, is_active AS isActive FROM courses ORDER BY is_active DESC, sort_order, title",
    ),
    students: all<{
      id: string;
      fullName: string;
      programme: string;
      status: string;
    }>(
      "SELECT id, full_name AS fullName, programme, status FROM students ORDER BY full_name",
    ),
    teachers: all<{ id: string; name: string }>(
      `SELECT t.id, u.full_name AS name
         FROM teachers t JOIN users u ON u.id = t.user_id
        WHERE u.deactivated_at IS NULL
        ORDER BY u.full_name`,
    ),
  };
}

export function sessionCounts(): {
  total: number;
  upcoming: number;
  completed: number;
  cancelled: number;
} {
  const now = new Date().toISOString();
  const row = one<{
    total: number;
    upcoming: number;
    completed: number;
    cancelled: number;
  }>(
    `SELECT COUNT(*) AS total,
            COALESCE(SUM(CASE WHEN status = 'scheduled' AND starts_at >= ? THEN 1 ELSE 0 END), 0) AS upcoming,
            COALESCE(SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END), 0) AS completed,
            COALESCE(SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END), 0) AS cancelled
       FROM class_sessions`,
    now,
  );
  return {
    total: row?.total ?? 0,
    upcoming: row?.upcoming ?? 0,
    completed: row?.completed ?? 0,
    cancelled: row?.cancelled ?? 0,
  };
}

/** A session that has attendance or is already in the past is history. */
export function sessionIsHistorical(session: { startsAt: string; attendanceCount: number }): boolean {
  return session.attendanceCount > 0 || new Date(session.startsAt).getTime() < Date.now();
}

/* ------------------------------------------------------------------ */
/* Writes                                                              */
/* ------------------------------------------------------------------ */

type SaveResult = { ok: true; id: string } | { ok: false; error: string };

function cleanText(value: unknown, max: number): string {
  return String(value ?? "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

function cleanMultiline(value: unknown, max: number): string | null {
  const text = String(value ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, " ")
    .trim()
    .slice(0, max);
  return text.length > 0 ? text : null;
}

function conflictFor(
  column: "teacher_id" | "student_id",
  value: string,
  startsAt: string,
  endsAt: string,
  excludeId: string,
): { id: string; startsAt: string } | undefined {
  return one<{ id: string; startsAt: string }>(
    `SELECT id, starts_at AS startsAt
       FROM class_sessions
      WHERE ${column} = ? AND id <> ? AND status <> 'cancelled'
        AND starts_at < ? AND ends_at > ?
      ORDER BY starts_at
      LIMIT 1`,
    value,
    excludeId,
    endsAt,
    startsAt,
  );
}

export function saveSession(input: {
  actorUserId: string;
  sessionId?: string;
  form: FormData;
}): SaveResult {
  const { form } = input;

  const courseId = String(form.get("course_id") ?? "").trim();
  const studentId = String(form.get("student_id") ?? "").trim();
  const teacherId = String(form.get("teacher_id") ?? "").trim();
  const date = String(form.get("date") ?? "").trim();
  const time = String(form.get("time") ?? "").trim();
  const duration = Number(form.get("duration_minutes") ?? 45);
  const sessionType = String(form.get("session_type") ?? "regular");
  const topic = cleanText(form.get("topic"), 160) || null;
  const location = cleanText(form.get("location"), 80) || "Online";
  const notes = cleanMultiline(form.get("notes_for_student"), 2000);
  const meetingRaw = String(form.get("meeting_url") ?? "").trim();

  const course = one<{ id: string; title: string; is_active: number }>(
    "SELECT id, title, is_active FROM courses WHERE id = ?",
    courseId,
  );
  if (!course) return { ok: false, error: "course_missing" };

  const student = one<{ id: string; full_name: string }>(
    "SELECT id, full_name FROM students WHERE id = ?",
    studentId,
  );
  if (!student) return { ok: false, error: "invalid_student" };

  const teacher = one<{ id: string; name: string }>(
    `SELECT t.id, u.full_name AS name
       FROM teachers t JOIN users u ON u.id = t.user_id
      WHERE t.id = ? AND u.deactivated_at IS NULL`,
    teacherId,
  );
  if (!teacher) return { ok: false, error: "teacher_missing" };

  const enrolled = one<{ id: string }>(
    `SELECT id FROM enrollments
      WHERE student_id = ? AND course_id = ? AND status = 'active'`,
    studentId,
    courseId,
  );
  if (!enrolled) return { ok: false, error: "student_not_enrolled" };

  const authorised = one<{ n: number }>(
    `SELECT 1 AS n FROM teacher_students
      WHERE teacher_id = ? AND student_id = ?
      UNION
     SELECT 1 AS n FROM enrollments
      WHERE teacher_id = ? AND student_id = ? AND course_id = ? AND status = 'active'
      LIMIT 1`,
    teacherId,
    studentId,
    teacherId,
    studentId,
    courseId,
  );
  if (!authorised) return { ok: false, error: "teacher_not_assigned" };

  if (!validDate(date) || !validTime(time)) return { ok: false, error: "invalid_time" };
  if (!Number.isInteger(duration) || duration < 15 || duration > 240) {
    return { ok: false, error: "invalid_duration" };
  }
  if (!(SESSION_TYPES as readonly string[]).includes(sessionType)) {
    return { ok: false, error: "invalid_session_type" };
  }

  const startsAt = new Date(`${date}T${time}:00+05:30`);
  if (Number.isNaN(startsAt.getTime())) return { ok: false, error: "invalid_time" };
  const check = istDateAndTime(startsAt.toISOString());
  if (check.date !== date || check.time !== time) return { ok: false, error: "invalid_time" };

  const year = Number(date.slice(0, 4));
  if (year < 2020 || year > 2035) return { ok: false, error: "invalid_time" };

  const startsIso = startsAt.toISOString();
  const endsIso = new Date(startsAt.getTime() + duration * 60_000).toISOString();

  let meetingUrl: string | null = null;
  let meetingProvider: string | null = null;
  if (meetingRaw) {
    const meeting = validateMeetingUrl(meetingRaw);
    if (!meeting.ok) return { ok: false, error: "invalid_meeting_url" };
    meetingUrl = meeting.url;
    meetingProvider = meeting.provider;
  }

  const existing = input.sessionId
    ? one<{
        id: string;
        course_id: string;
        teacher_id: string;
        student_id: string;
        starts_at: string;
        ends_at: string;
        session_type: string;
        status: string;
        attendanceCount: number;
      }>(
        `SELECT cs.id, cs.course_id, cs.teacher_id, cs.student_id, cs.starts_at,
                cs.ends_at, cs.session_type, cs.status,
                (SELECT COUNT(*) FROM attendance a WHERE a.session_id = cs.id) AS attendanceCount
           FROM class_sessions cs WHERE cs.id = ?`,
        input.sessionId,
      )
    : undefined;
  if (input.sessionId && !existing) return { ok: false, error: "not_found" };

  if (existing) {
    const historical =
      existing.attendanceCount > 0 || new Date(existing.starts_at).getTime() < Date.now();
    if (historical) {
      const scheduleChanged =
        existing.course_id !== courseId ||
        existing.teacher_id !== teacherId ||
        existing.student_id !== studentId ||
        existing.starts_at !== startsIso ||
        existing.ends_at !== endsIso ||
        existing.session_type !== sessionType;
      if (scheduleChanged) return { ok: false, error: "history_locked" };
    }
    if (existing.status === "cancelled") {
      return { ok: false, error: "cannot_edit_cancelled" };
    }
  }

  const teacherConflict = conflictFor(
    "teacher_id",
    teacherId,
    startsIso,
    endsIso,
    existing?.id ?? "",
  );
  if (teacherConflict) return { ok: false, error: "conflict_teacher" };

  const studentConflict = conflictFor(
    "student_id",
    studentId,
    startsIso,
    endsIso,
    existing?.id ?? "",
  );
  if (studentConflict) return { ok: false, error: "conflict_student" };

  const id = existing?.id ?? randomUUID();
  const now = new Date().toISOString();

  try {
    if (existing) {
      run(
        `UPDATE class_sessions
            SET course_id = ?, teacher_id = ?, student_id = ?, starts_at = ?,
                ends_at = ?, topic = ?, location = ?, session_type = ?,
                meeting_url = ?, meeting_provider = ?, notes_for_student = ?,
                duration_minutes = ?, updated_at = ?
          WHERE id = ?`,
        courseId,
        teacherId,
        studentId,
        startsIso,
        endsIso,
        topic,
        location,
        sessionType,
        meetingUrl,
        meetingProvider,
        notes,
        duration,
        now,
        id,
      );
    } else {
      run(
        `INSERT INTO class_sessions
           (id, course_id, teacher_id, student_id, starts_at, ends_at, topic,
            location, status, session_type, meeting_url, meeting_provider,
            created_by_user_id, notes_for_student, duration_minutes,
            created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'scheduled', ?, ?, ?, ?, ?, ?, ?, ?)`,
        id,
        courseId,
        teacherId,
        studentId,
        startsIso,
        endsIso,
        topic,
        location,
        sessionType,
        meetingUrl,
        meetingProvider,
        input.actorUserId,
        notes,
        duration,
        now,
        now,
      );
    }

    recordAudit({
      actorUserId: input.actorUserId,
      action: existing ? "session.update" : "session.create",
      entity: "class_sessions",
      entityId: id,
      detail: `${student.full_name} · ${course.title} · ${date} ${time} IST`,
    });
  } catch (error) {
    console.error(
      "[admin] class save failed:",
      error instanceof Error ? error.name : "unknown error",
    );
    return { ok: false, error: "server" };
  }

  return { ok: true, id };
}

export function cancelSession(input: {
  actorUserId: string;
  sessionId: string;
  reason: unknown;
}): SaveResult {
  const reason = cleanText(input.reason, 500);
  if (reason.length < 5) return { ok: false, error: "cancel_reason" };

  const session = one<{
    id: string;
    status: string;
    starts_at: string;
    attendanceCount: number;
  }>(
    `SELECT cs.id, cs.status, cs.starts_at,
            (SELECT COUNT(*) FROM attendance a WHERE a.session_id = cs.id) AS attendanceCount
       FROM class_sessions cs WHERE cs.id = ?`,
    input.sessionId,
  );
  if (!session) return { ok: false, error: "not_found" };
  if (session.attendanceCount > 0) return { ok: false, error: "attendance_exists" };
  if (session.status === "cancelled") return { ok: true, id: session.id };
  if (session.status !== "scheduled") return { ok: false, error: "cannot_cancel" };

  const now = new Date().toISOString();
  run(
    `UPDATE class_sessions
        SET status = 'cancelled', cancellation_reason = ?,
            cancelled_by_user_id = ?, updated_at = ?
      WHERE id = ?`,
    reason,
    input.actorUserId,
    now,
    session.id,
  );
  recordAudit({
    actorUserId: input.actorUserId,
    action: "session.cancel",
    entity: "class_sessions",
    entityId: session.id,
    detail: reason.slice(0, 160),
  });
  return { ok: true, id: session.id };
}

export function restoreSession(input: {
  actorUserId: string;
  sessionId: string;
}): SaveResult {
  const session = one<{
    id: string;
    status: string;
    starts_at: string;
    ends_at: string;
    teacher_id: string;
    student_id: string;
    attendanceCount: number;
  }>(
    `SELECT cs.id, cs.status, cs.starts_at, cs.ends_at, cs.teacher_id, cs.student_id,
            (SELECT COUNT(*) FROM attendance a WHERE a.session_id = cs.id) AS attendanceCount
       FROM class_sessions cs WHERE cs.id = ?`,
    input.sessionId,
  );
  if (!session) return { ok: false, error: "not_found" };
  if (session.status !== "cancelled") return { ok: false, error: "cannot_restore" };
  if (session.attendanceCount > 0) return { ok: false, error: "attendance_exists" };

  const teacherConflict = conflictFor(
    "teacher_id",
    session.teacher_id,
    session.starts_at,
    session.ends_at,
    session.id,
  );
  const studentConflict = conflictFor(
    "student_id",
    session.student_id,
    session.starts_at,
    session.ends_at,
    session.id,
  );
  if (teacherConflict) return { ok: false, error: "conflict_teacher" };
  if (studentConflict) return { ok: false, error: "conflict_student" };

  run(
    `UPDATE class_sessions
        SET status = 'scheduled', cancellation_reason = NULL,
            cancelled_by_user_id = NULL, updated_at = ?
      WHERE id = ?`,
    new Date().toISOString(),
    session.id,
  );
  recordAudit({
    actorUserId: input.actorUserId,
    action: "session.restore",
    entity: "class_sessions",
    entityId: session.id,
    detail: "cancelled class restored to scheduled",
  });
  return { ok: true, id: session.id };
}
