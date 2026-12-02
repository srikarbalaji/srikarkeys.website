import { all, one } from "@/lib/db";
import type { Role } from "@/lib/auth";

/**
 * Read-only queries used by the portal dashboards.
 *
 * Every student-facing query takes an explicit student id that the caller has
 * already authorised through lib/auth.ts. Nothing here decides permissions.
 */

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/** Start and end of "today" in the academy timezone (IST, fixed offset). */
export function istDayRange(reference = new Date()): { start: string; end: string } {
  const day = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(reference);
  const start = new Date(`${day}T00:00:00+05:30`);
  return {
    start: start.toISOString(),
    end: new Date(start.getTime() + DAY).toISOString(),
  };
}

export function istToday(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export type PortalClass = {
  id: string;
  startsAt: string;
  endsAt: string;
  topic: string | null;
  status: string;
  sessionType: string;
  meetingUrl: string | null;
  meetingProvider: string | null;
  location: string;
  courseTitle: string;
  teacherName: string;
  studentName?: string;
};

const classColumns = `
  cs.id, cs.starts_at AS startsAt, cs.ends_at AS endsAt, cs.topic, cs.status,
  cs.session_type AS sessionType, cs.meeting_url AS meetingUrl,
  cs.meeting_provider AS meetingProvider, cs.location,
  c.title AS courseTitle, u.full_name AS teacherName`;

const classJoins = `
  FROM class_sessions cs
  JOIN courses c ON c.id = cs.course_id
  JOIN teachers t ON t.id = cs.teacher_id
  JOIN users u ON u.id = t.user_id`;

export function upcomingClasses(studentId: string, limit = 5): PortalClass[] {
  return all<PortalClass>(
    `SELECT ${classColumns} ${classJoins}
      WHERE cs.student_id = ? AND cs.status = 'scheduled' AND cs.ends_at >= ?
      ORDER BY cs.starts_at
      LIMIT ?`,
    studentId,
    new Date().toISOString(),
    limit,
  );
}

export function upcomingClassCount(studentId: string, days = 7): number {
  const now = new Date();
  return (
    one<{ n: number }>(
      `SELECT COUNT(*) AS n FROM class_sessions
        WHERE student_id = ? AND status = 'scheduled'
          AND starts_at >= ? AND starts_at < ?`,
      studentId,
      now.toISOString(),
      new Date(now.getTime() + days * DAY).toISOString(),
    )?.n ?? 0
  );
}

export type AttendanceSummary = {
  present: number;
  late: number;
  absent: number;
  excused: number;
  total: number;
  rate: number;
};

export function attendanceSummary(studentId: string): AttendanceSummary {
  const rows = all<{ status: string; n: number }>(
    "SELECT status, COUNT(*) AS n FROM attendance WHERE student_id = ? GROUP BY status",
    studentId,
  );
  const get = (status: string) =>
    rows.find((row) => row.status === status)?.n ?? 0;
  const present = get("present");
  const late = get("late");
  const absent = get("absent");
  const excused = get("excused");
  const total = present + late + absent + excused;
  return {
    present,
    late,
    absent,
    excused,
    total,
    rate: total === 0 ? 0 : Math.round(((present + late) / total) * 100),
  };
}

export type HomeworkSummary = { pending: number; overdue: number; submitted: number };

export function homeworkSummary(studentId: string): HomeworkSummary {
  const now = new Date().toISOString();
  const row = one<{ pending: number; overdue: number; submitted: number }>(
    `SELECT
        COALESCE(SUM(CASE WHEN ha.status = 'assigned' AND ha.due_at >= ? THEN 1 ELSE 0 END), 0) AS pending,
        COALESCE(SUM(CASE WHEN ha.status = 'assigned' AND ha.due_at < ? THEN 1 ELSE 0 END), 0) AS overdue,
        COALESCE(SUM(CASE WHEN ha.status IN ('submitted', 'completed') THEN 1 ELSE 0 END), 0) AS submitted
       FROM homework_assignments ha
       JOIN homework h ON h.id = ha.homework_id
      WHERE ha.student_id = ? AND h.status = 'published'`,
    now,
    now,
    studentId,
  );
  return {
    pending: row?.pending ?? 0,
    overdue: row?.overdue ?? 0,
    submitted: row?.submitted ?? 0,
  };
}

export function feeBalance(studentId: string): {
  duePaise: number;
  invoiceCount: number;
} {
  const row = one<{ duePaise: number; invoiceCount: number }>(
    `SELECT COALESCE(SUM(amount_paise - paid_paise), 0) AS duePaise, COUNT(*) AS invoiceCount
       FROM fees
      WHERE student_id = ? AND voided_at IS NULL AND amount_paise > paid_paise`,
    studentId,
  );
  return { duePaise: row?.duePaise ?? 0, invoiceCount: row?.invoiceCount ?? 0 };
}

export type FeedbackItem = {
  body: string;
  subject: string | null;
  createdAt: string;
  teacherName: string;
};

/** Shared feedback only — private teacher notes are never returned here. */
export function latestFeedback(studentId: string): FeedbackItem | undefined {
  return one<FeedbackItem>(
    `SELECT f.body, f.subject, f.created_at AS createdAt, u.full_name AS teacherName
       FROM feedback f
       JOIN teachers t ON t.id = f.teacher_id
       JOIN users u ON u.id = t.user_id
      WHERE f.student_id = ? AND f.visibility = 'shared'
      ORDER BY f.created_at DESC
      LIMIT 1`,
    studentId,
  );
}

export type PublishedReport = {
  id: string;
  periodLabel: string;
  kind: string;
  publishedAt: string;
};

export function latestPublishedReport(
  studentId: string,
): PublishedReport | undefined {
  return one<PublishedReport>(
    `SELECT id, period_label AS periodLabel, kind, published_at AS publishedAt
       FROM progress_reports
      WHERE student_id = ? AND status = 'published'
      ORDER BY published_at DESC, created_at DESC
      LIMIT 1`,
    studentId,
  );
}

export type Announcement = {
  id: string;
  title: string;
  body: string;
  publishedAt: string;
  pinned: number;
  audience: string;
};

/**
 * Which announcement audiences a role may read. Parents are guardians of
 * enrolled students, so they see parent notices and student notices — the
 * narrower `parents` audience exists for guardian-only notices.
 */
function announcementAudience(role: Role): string[] {
  if (role === "teacher") return ["all", "teachers"];
  if (role === "admin") return ["all", "parents", "students", "teachers"];
  if (role === "parent") return ["all", "parents", "students"];
  return ["all", "students"];
}

/**
 * The audience test for one account. Role-wide notices use the existing
 * audience list; a targeted notice is visible only to the named student's
 * account (and that student's linked parents) or to students actively
 * enrolled in the named course. The ids come from the session user, never a
 * query parameter, so a crafted URL cannot widen what a role may read.
 */
function announcementVisibility(role: Role, userId: string): {
  sql: string;
  params: string[];
} {
  const audience = announcementAudience(role);
  const placeholders = audience.map(() => "?").join(", ");
  if (role === "teacher" || role === "admin") {
    return { sql: `a.audience IN (${placeholders})`, params: audience };
  }

  const familyStudents = `(
    SELECT s.id FROM students s WHERE s.login_user_id = ?
    UNION
    SELECT sp.student_id FROM student_parents sp WHERE sp.user_id = ?
  )`;

  return {
    sql: `(
      a.audience IN (${placeholders})
      OR (a.audience = 'student' AND a.student_id IN ${familyStudents})
      OR (a.audience = 'course' AND a.course_id IN (
            SELECT e.course_id FROM enrollments e
             WHERE e.status = 'active' AND e.student_id IN ${familyStudents}
          ))
    )`,
    params: [...audience, userId, userId, userId, userId],
  };
}

export function announcementsFor(role: Role, limit = 3, userId = ""): Announcement[] {
  const visibility = announcementVisibility(role, userId);
  return all<Announcement>(
    `SELECT id, title, body, published_at AS publishedAt, pinned, audience
       FROM announcements a
      WHERE a.status = 'published'
        AND ${visibility.sql}
        AND (a.expires_at IS NULL OR a.expires_at > ?)
      ORDER BY a.pinned DESC, a.published_at DESC
      LIMIT ?`,
    ...visibility.params,
    new Date().toISOString(),
    limit,
  );
}

export function unreadAnnouncementCount(role: Role, userId: string): number {
  const visibility = announcementVisibility(role, userId);
  return (
    one<{ n: number }>(
      `SELECT COUNT(*) AS n
         FROM announcements a
        WHERE a.status = 'published'
          AND ${visibility.sql}
          AND (a.expires_at IS NULL OR a.expires_at > ?)
          AND NOT EXISTS (
            SELECT 1 FROM announcement_reads r
             WHERE r.announcement_id = a.id AND r.user_id = ?
          )`,
      ...visibility.params,
      new Date().toISOString(),
      userId,
    )?.n ?? 0
  );
}

export type ReceiptSummary = {
  id: string;
  receiptNo: string;
  amountPaise: number;
  issuedOn: string;
  description: string;
};

export function recentReceipts(
  studentId: string,
  limit = 3,
): ReceiptSummary[] {
  return all<ReceiptSummary>(
    `SELECT r.id, r.receipt_no AS receiptNo, r.amount_paise AS amountPaise,
            r.issued_on AS issuedOn, f.description
       FROM receipts r
       JOIN fees f ON f.id = r.fee_id
      WHERE f.student_id = ? AND r.voided_at IS NULL
      ORDER BY r.issued_on DESC
      LIMIT ?`,
    studentId,
    limit,
  );
}

export type HomeworkEntry = {
  id: string;
  title: string;
  dueAt: string;
  status: string;
  teacherComment: string | null;
  courseTitle: string;
};

export function homeworkForStudent(
  studentId: string,
  limit = 6,
): HomeworkEntry[] {
  return all<HomeworkEntry>(
    `SELECT ha.id, h.title, ha.due_at AS dueAt, ha.status,
            ha.teacher_comment AS teacherComment, c.title AS courseTitle
       FROM homework_assignments ha
       JOIN homework h ON h.id = ha.homework_id
       JOIN courses c ON c.id = h.course_id
      WHERE ha.student_id = ? AND h.status = 'published'
      ORDER BY ha.due_at DESC
      LIMIT ?`,
    studentId,
    limit,
  );
}

export function teacherDaySessions(teacherId: string): PortalClass[] {
  const { start, end } = istDayRange();
  return all<PortalClass>(
    `SELECT ${classColumns}, s.full_name AS studentName
       FROM class_sessions cs
       JOIN courses c ON c.id = cs.course_id
       JOIN teachers t ON t.id = cs.teacher_id
       JOIN users u ON u.id = t.user_id
       JOIN students s ON s.id = cs.student_id
      WHERE cs.teacher_id = ? AND cs.starts_at >= ? AND cs.starts_at < ?
        AND cs.status <> 'cancelled'
      ORDER BY cs.starts_at`,
    teacherId,
    start,
    end,
  );
}

export function teacherStats(teacherId: string): {
  students: number;
  today: number;
  attendanceToMark: number;
  homeworkToReview: number;
} {
  const { start, end } = istDayRange();
  const today = new Date().toISOString();
  return {
    students:
      one<{ n: number }>(
        "SELECT COUNT(*) AS n FROM teacher_students WHERE teacher_id = ?",
        teacherId,
      )?.n ?? 0,
    today:
      one<{ n: number }>(
        `SELECT COUNT(*) AS n FROM class_sessions
          WHERE teacher_id = ? AND starts_at >= ? AND starts_at < ?
            AND status <> 'cancelled'`,
        teacherId,
        start,
        end,
      )?.n ?? 0,
    attendanceToMark:
      one<{ n: number }>(
        `SELECT COUNT(*) AS n
           FROM class_sessions cs
          WHERE cs.teacher_id = ? AND cs.ends_at < ? AND cs.status <> 'cancelled'
            AND NOT EXISTS (
              SELECT 1 FROM attendance a
               WHERE a.session_id = cs.id AND a.student_id = cs.student_id
            )`,
        teacherId,
        today,
      )?.n ?? 0,
    homeworkToReview:
      one<{ n: number }>(
        `SELECT COUNT(*) AS n
           FROM homework_assignments ha
           JOIN homework h ON h.id = ha.homework_id
          WHERE h.teacher_id = ? AND ha.status = 'submitted'`,
        teacherId,
      )?.n ?? 0,
  };
}

export function adminStats(): {
  activeStudents: number;
  activeTeachers: number;
  todayClasses: number;
  outstandingPaise: number;
} {
  const { start, end } = istDayRange();
  return {
    activeStudents:
      one<{ n: number }>(
        "SELECT COUNT(*) AS n FROM students WHERE status = 'active'",
      )?.n ?? 0,
    activeTeachers:
      one<{ n: number }>("SELECT COUNT(*) AS n FROM teachers")?.n ?? 0,
    todayClasses:
      one<{ n: number }>(
        `SELECT COUNT(*) AS n FROM class_sessions
          WHERE starts_at >= ? AND starts_at < ? AND status <> 'cancelled'`,
        start,
        end,
      )?.n ?? 0,
    outstandingPaise:
      one<{ n: number }>(
        `SELECT COALESCE(SUM(amount_paise - paid_paise), 0) AS n
           FROM fees
          WHERE voided_at IS NULL AND amount_paise > paid_paise`,
      )?.n ?? 0,
  };
}

export function adminAttention(): {
  reportsToReview: number;
  homeworkOverdue: number;
  feesOverdue: number;
  newEnquiries: number;
} {
  return {
    reportsToReview:
      one<{ n: number }>(
        "SELECT COUNT(*) AS n FROM progress_reports WHERE status = 'submitted'",
      )?.n ?? 0,
    homeworkOverdue:
      one<{ n: number }>(
        `SELECT COUNT(*) AS n
           FROM homework_assignments ha
           JOIN homework h ON h.id = ha.homework_id
          WHERE h.status = 'published' AND ha.status = 'assigned' AND ha.due_at < ?`,
        new Date().toISOString(),
      )?.n ?? 0,
    feesOverdue:
      one<{ n: number }>(
        `SELECT COUNT(*) AS n FROM fees
          WHERE voided_at IS NULL AND amount_paise > paid_paise AND due_on < ?`,
        istToday(),
      )?.n ?? 0,
    newEnquiries:
      one<{ n: number }>(
        "SELECT COUNT(*) AS n FROM enquiries WHERE status = 'new'",
      )?.n ?? 0,
  };
}

export type EnquirySummary = {
  id: string;
  guardianName: string;
  studentName: string;
  course: string;
  createdAt: string;
  status: string;
};

export function recentEnquiries(limit = 4): EnquirySummary[] {
  return all<EnquirySummary>(
    `SELECT id, guardian_name AS guardianName, student_name AS studentName,
            course, created_at AS createdAt, status
       FROM enquiries
      ORDER BY created_at DESC
      LIMIT ?`,
    limit,
  );
}
