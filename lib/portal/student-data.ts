import { all, one } from "@/lib/db";
import type { PortalClass } from "@/lib/portal/overview";

/**
 * Read queries for the Student & Parent portal sections.
 *
 * Every function takes a student id that the caller has already authorised
 * through lib/auth.ts. Visibility rules that belong to the data (resource
 * audience, published-only reports) are enforced here in SQL, not in the UI.
 */

const MINUTE = 60_000;

/* ------------------------------------------------------------------ */
/* Classes                                                             */
/* ------------------------------------------------------------------ */

export type PortalSession = PortalClass & {
  notesForStudent: string | null;
  cancellationReason: string | null;
  rescheduledFromId: string | null;
};

const sessionColumns = `
  cs.id, cs.starts_at AS startsAt, cs.ends_at AS endsAt, cs.topic, cs.status,
  cs.session_type AS sessionType, cs.meeting_url AS meetingUrl,
  cs.meeting_provider AS meetingProvider, cs.location,
  cs.notes_for_student AS notesForStudent,
  cs.cancellation_reason AS cancellationReason,
  cs.rescheduled_from_id AS rescheduledFromId,
  c.title AS courseTitle, u.full_name AS teacherName`;

export function classesForStudent(
  studentId: string,
  options: { from?: string; to?: string; limit?: number; order?: "asc" | "desc" } = {},
): PortalSession[] {
  const order = options.order === "desc" ? "DESC" : "ASC";
  const params: (string | number)[] = [studentId];
  let range = "";
  if (options.from) {
    range += " AND cs.starts_at >= ?";
    params.push(options.from);
  }
  if (options.to) {
    range += " AND cs.starts_at < ?";
    params.push(options.to);
  }
  params.push(options.limit ?? 60);
  return all<PortalSession>(
    `SELECT ${sessionColumns}
       FROM class_sessions cs
       JOIN courses c ON c.id = cs.course_id
       JOIN teachers t ON t.id = cs.teacher_id
       JOIN users u ON u.id = t.user_id
      WHERE cs.student_id = ?${range}
      ORDER BY cs.starts_at ${order}
      LIMIT ?`,
    ...params,
  );
}

/* ------------------------------------------------------------------ */
/* Attendance                                                          */
/* ------------------------------------------------------------------ */

export type AttendanceRow = {
  id: string;
  sessionId: string;
  startsAt: string;
  status: string;
  note: string | null;
  topic: string | null;
  courseTitle: string;
  teacherName: string;
};

export function attendanceHistory(
  studentId: string,
  options: { status?: string; limit?: number; offset?: number } = {},
): AttendanceRow[] {
  const status = options.status;
  const params: (string | number)[] = [studentId];
  let filter = "";
  if (status) {
    filter = " AND a.status = ?";
    params.push(status);
  }
  params.push(options.limit ?? 20, options.offset ?? 0);
  return all<AttendanceRow>(
    `SELECT a.id, a.session_id AS sessionId, cs.starts_at AS startsAt, a.status, a.note,
            cs.topic, c.title AS courseTitle, u.full_name AS teacherName
       FROM attendance a
       JOIN class_sessions cs ON cs.id = a.session_id
       JOIN courses c ON c.id = cs.course_id
       JOIN teachers t ON t.id = cs.teacher_id
       JOIN users u ON u.id = t.user_id
      WHERE a.student_id = ?${filter}
      ORDER BY cs.starts_at DESC
      LIMIT ? OFFSET ?`,
    ...params,
  );
}

export function attendanceCount(studentId: string, status?: string): number {
  return (
    one<{ n: number }>(
      status
        ? "SELECT COUNT(*) AS n FROM attendance WHERE student_id = ? AND status = ?"
        : "SELECT COUNT(*) AS n FROM attendance WHERE student_id = ?",
      ...(status ? [studentId, status] : [studentId]),
    )?.n ?? 0
  );
}

/* ------------------------------------------------------------------ */
/* Homework                                                            */
/* ------------------------------------------------------------------ */

export type HomeworkRow = {
  id: string;
  homeworkId: string;
  title: string;
  instructions: string;
  studentInstructions: string | null;
  dueAt: string;
  status: string;
  submittedAt: string | null;
  submissionNote: string | null;
  submissionFileId: string | null;
  teacherComment: string | null;
  reviewedAt: string | null;
  category: string | null;
  courseTitle: string;
  teacherName: string;
  createdAt: string;
  displayStatus: "pending" | "overdue" | "submitted" | "reviewed";
};

const homeworkColumns = `
  ha.id, ha.homework_id AS homeworkId, h.title, h.instructions,
  h.student_instructions AS studentInstructions, ha.due_at AS dueAt, ha.status,
  ha.submitted_at AS submittedAt, ha.submission_note AS submissionNote,
  ha.submission_file_id AS submissionFileId, ha.teacher_comment AS teacherComment,
  ha.reviewed_at AS reviewedAt, h.category, h.created_at AS createdAt,
  c.title AS courseTitle, u.full_name AS teacherName`;

function withDisplayStatus(row: HomeworkRow): HomeworkRow {
  const overdue =
    row.status === "assigned" && new Date(row.dueAt).getTime() < Date.now();
  return {
    ...row,
    displayStatus:
      row.status === "completed"
        ? "reviewed"
        : row.status === "submitted"
          ? "submitted"
          : overdue
            ? "overdue"
            : "pending",
  };
}

export function homeworkList(
  studentId: string,
  options: { filter?: string; limit?: number } = {},
): HomeworkRow[] {
  const rows = all<HomeworkRow>(
    `SELECT ${homeworkColumns}
       FROM homework_assignments ha
       JOIN homework h ON h.id = ha.homework_id
       JOIN courses c ON c.id = h.course_id
       JOIN teachers t ON t.id = h.teacher_id
       JOIN users u ON u.id = t.user_id
      WHERE ha.student_id = ? AND h.status = 'published'
      ORDER BY ha.due_at DESC
      LIMIT ?`,
    studentId,
    options.limit ?? 60,
  ).map(withDisplayStatus);

  const filter = options.filter;
  if (!filter || filter === "all") return rows;
  return rows.filter((row) => row.displayStatus === filter);
}

export type HomeworkLink = { label: string; url: string; kind: string };

export type HomeworkDetail = HomeworkRow & {
  links: HomeworkLink[];
  attachments: { id: string; name: string; mimeType: string; sizeBytes: number }[];
  courseLevel: string;
  durationMinutes: number;
};

/** Returns only homework assigned to this student; anything else is undefined. */
export function homeworkDetail(
  studentId: string,
  assignmentId: string,
): HomeworkDetail | undefined {
  const row = one<HomeworkRow>(
    `SELECT ${homeworkColumns}
       FROM homework_assignments ha
       JOIN homework h ON h.id = ha.homework_id
       JOIN courses c ON c.id = h.course_id
       JOIN teachers t ON t.id = h.teacher_id
       JOIN users u ON u.id = t.user_id
      WHERE ha.id = ? AND ha.student_id = ? AND h.status = 'published'`,
    assignmentId,
    studentId,
  );
  if (!row) return undefined;

  const links = all<HomeworkLink>(
    `SELECT label, url, kind FROM homework_links
      WHERE homework_id = ? ORDER BY sort_order, label`,
    row.homeworkId,
  );
  const attachments = all<{
    id: string;
    name: string;
    mimeType: string;
    sizeBytes: number;
  }>(
    `SELECT f.id, f.original_name AS name, f.mime_type AS mimeType, f.size_bytes AS sizeBytes
       FROM homework_files hf
       JOIN files f ON f.id = hf.file_id
      WHERE hf.homework_id = ?
      ORDER BY hf.sort_order`,
    row.homeworkId,
  );
  const course = one<{ level: string; durationMinutes: number }>(
    "SELECT level, duration_minutes AS durationMinutes FROM courses WHERE id = (SELECT course_id FROM homework WHERE id = ?)",
    row.homeworkId,
  );

  return {
    ...withDisplayStatus(row),
    links,
    attachments,
    courseLevel: course?.level ?? "",
    durationMinutes: course?.durationMinutes ?? 60,
  };
}

/* ------------------------------------------------------------------ */
/* Videos and learning resources                                       */
/* ------------------------------------------------------------------ */

export type LibraryItem = {
  id: string;
  title: string;
  description: string | null;
  kind: string;
  url: string | null;
  fileId: string | null;
  videoProvider: string | null;
  thumbnailFileId: string | null;
  materialType: string | null;
  category: string | null;
  level: string | null;
  instrument: string | null;
  createdAt: string;
  teacherName: string | null;
};

/**
 * Authorised library items only:
 *   all      → every published item
 *   student  → items assigned to this student
 *   course   → items for a course the student is actively enrolled in
 */
const visibilityClause = `(
  r.audience = 'all'
  OR (r.audience = 'student' AND r.student_id = ?)
  OR (r.audience = 'course' AND r.course_id IN (
        SELECT course_id FROM enrollments WHERE student_id = ? AND status = 'active'))
)`;

export function libraryItems(
  studentId: string,
  options: {
    kinds: ("video" | "pdf" | "link")[];
    q?: string;
    category?: string;
    limit?: number;
  },
): LibraryItem[] {
  const placeholders = options.kinds.map(() => "?").join(", ");
  // Bind in SQL order: kind placeholders appear before the visibility clause.
  const params: (string | number)[] = [...options.kinds, studentId, studentId];
  let filter = "";
  if (options.q) {
    filter += " AND (lower(r.title) LIKE ? OR lower(coalesce(r.description,'')) LIKE ?)";
    const like = `%${options.q.toLowerCase()}%`;
    params.push(like, like);
  }
  if (options.category) {
    filter += " AND r.category = ?";
    params.push(options.category);
  }
  params.push(options.limit ?? 60);
  return all<LibraryItem>(
    `SELECT r.id, r.title, r.description, r.kind, r.url, r.file_id AS fileId,
            r.video_provider AS videoProvider,
            r.thumbnail_file_id AS thumbnailFileId,
            r.material_type AS materialType,
            r.category, r.level, r.instrument, r.created_at AS createdAt,
            u.full_name AS teacherName
       FROM resources r
       LEFT JOIN teachers t ON t.id = r.teacher_id
       LEFT JOIN users u ON u.id = t.user_id
      WHERE r.is_published = 1 AND r.archived_at IS NULL
        AND r.kind IN (${placeholders}) AND ${visibilityClause}${filter}
      ORDER BY r.sort_order, r.created_at DESC
      LIMIT ?`,
    ...params,
  );
}

export function libraryItem(
  studentId: string,
  resourceId: string,
): LibraryItem | undefined {
  return one<LibraryItem>(
    `SELECT r.id, r.title, r.description, r.kind, r.url, r.file_id AS fileId,
            r.video_provider AS videoProvider,
            r.thumbnail_file_id AS thumbnailFileId,
            r.material_type AS materialType,
            r.category, r.level, r.instrument, r.created_at AS createdAt,
            u.full_name AS teacherName
       FROM resources r
       LEFT JOIN teachers t ON t.id = r.teacher_id
       LEFT JOIN users u ON u.id = t.user_id
      WHERE r.id = ? AND r.is_published = 1 AND r.archived_at IS NULL
        AND ${visibilityClause}`,
    resourceId,
    studentId,
    studentId,
  );
}

/* ------------------------------------------------------------------ */
/* Progress reports                                                    */
/* ------------------------------------------------------------------ */

export type ReportRow = {
  id: string;
  periodLabel: string;
  kind: string;
  quarter: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  publishedAt: string | null;
  summary: string;
  strengths: string | null;
  focus: string | null;
  nextQuarterGoals: string | null;
  attendanceSummary: string | null;
  teacherName: string;
};

/** Published reports only — drafts and submitted reports never leave the academy. */
export function publishedReports(studentId: string): ReportRow[] {
  return all<ReportRow>(
    `SELECT r.id, r.period_label AS periodLabel, r.kind, r.quarter,
            r.period_start AS periodStart, r.period_end AS periodEnd,
            r.published_at AS publishedAt, r.summary, r.strengths, r.focus,
            r.next_quarter_goals AS nextQuarterGoals,
            r.attendance_summary AS attendanceSummary,
            u.full_name AS teacherName
       FROM progress_reports r
       JOIN teachers t ON t.id = r.teacher_id
       JOIN users u ON u.id = t.user_id
      WHERE r.student_id = ? AND r.status = 'published'
      ORDER BY r.published_at DESC, r.created_at DESC`,
    studentId,
  );
}

export function publishedReport(
  studentId: string,
  reportId: string,
): ReportRow | undefined {
  return one<ReportRow>(
    `SELECT r.id, r.period_label AS periodLabel, r.kind, r.quarter,
            r.period_start AS periodStart, r.period_end AS periodEnd,
            r.published_at AS publishedAt, r.summary, r.strengths, r.focus,
            r.next_quarter_goals AS nextQuarterGoals,
            r.attendance_summary AS attendanceSummary,
            u.full_name AS teacherName
       FROM progress_reports r
       JOIN teachers t ON t.id = r.teacher_id
       JOIN users u ON u.id = t.user_id
      WHERE r.id = ? AND r.student_id = ? AND r.status = 'published'`,
    reportId,
    studentId,
  );
}

export type GradeRow = { category: string; grade: string; comment: string | null };

export function reportGrades(reportId: string): GradeRow[] {
  return all<GradeRow>(
    `SELECT category, grade, comment FROM report_card_grades
      WHERE report_id = ?
      ORDER BY CASE category
        WHEN 'attendance' THEN 1 WHEN 'sight_reading' THEN 2 WHEN 'aural' THEN 3
        WHEN 'musical_expression' THEN 4 WHEN 'theory' THEN 5
        WHEN 'practical' THEN 6 WHEN 'technique' THEN 7 END`,
    reportId,
  );
}

/* ------------------------------------------------------------------ */
/* Fees, invoices and receipts                                         */
/* ------------------------------------------------------------------ */

export type FeeRow = {
  id: string;
  invoiceNo: string;
  description: string;
  subtotalPaise: number;
  discountPaise: number;
  adjustmentPaise: number;
  amountPaise: number;
  paidPaise: number;
  currency: string;
  dueOn: string;
  status: string;
  paidOn: string | null;
  method: string | null;
  notes: string | null;
  createdAt: string | null;
};

export function feesForStudent(studentId: string): FeeRow[] {
  return all<FeeRow>(
    `SELECT id, invoice_no AS invoiceNo, description,
            subtotal_paise AS subtotalPaise, discount_paise AS discountPaise,
            adjustment_paise AS adjustmentPaise, amount_paise AS amountPaise,
            paid_paise AS paidPaise, currency, due_on AS dueOn, status,
            paid_on AS paidOn, method, notes, created_at AS createdAt
       FROM fees
      WHERE student_id = ? AND voided_at IS NULL
      ORDER BY due_on DESC`,
    studentId,
  );
}

export function feeDetail(studentId: string, feeId: string): FeeRow | undefined {
  return one<FeeRow>(
    `SELECT id, invoice_no AS invoiceNo, description,
            subtotal_paise AS subtotalPaise, discount_paise AS discountPaise,
            adjustment_paise AS adjustmentPaise, amount_paise AS amountPaise,
            paid_paise AS paidPaise, currency, due_on AS dueOn, status,
            paid_on AS paidOn, method, notes, created_at AS createdAt
       FROM fees
      WHERE id = ? AND student_id = ? AND voided_at IS NULL`,
    feeId,
    studentId,
  );
}

export type PaymentRow = {
  id: string;
  amountPaise: number;
  paidOn: string;
  method: string;
  reference: string | null;
  receiptNo: string | null;
  receiptId: string | null;
};

export function paymentsForFee(feeId: string): PaymentRow[] {
  return all<PaymentRow>(
    `SELECT p.id, p.amount_paise AS amountPaise, p.paid_on AS paidOn, p.method,
            p.reference, r.receipt_no AS receiptNo, r.id AS receiptId
       FROM payments p
       LEFT JOIN receipts r ON r.payment_id = p.id AND r.voided_at IS NULL
      WHERE p.fee_id = ?
      ORDER BY p.paid_on`,
    feeId,
  );
}

export type ReceiptRow = {
  id: string;
  receiptNo: string;
  amountPaise: number;
  issuedOn: string;
  method: string | null;
  invoiceNo: string;
  feeId: string;
  description: string;
  studentId: string;
};

export function receiptsForStudent(studentId: string): ReceiptRow[] {
  return all<ReceiptRow>(
    `SELECT r.id, r.receipt_no AS receiptNo, r.amount_paise AS amountPaise,
            r.issued_on AS issuedOn, r.method, f.invoice_no AS invoiceNo,
            f.id AS feeId, f.description, f.student_id AS studentId
       FROM receipts r
       JOIN fees f ON f.id = r.fee_id
      WHERE f.student_id = ? AND r.voided_at IS NULL
      ORDER BY r.issued_on DESC`,
    studentId,
  );
}

export function receiptDetail(
  studentId: string,
  receiptId: string,
): ReceiptRow | undefined {
  return one<ReceiptRow>(
    `SELECT r.id, r.receipt_no AS receiptNo, r.amount_paise AS amountPaise,
            r.issued_on AS issuedOn, r.method, f.invoice_no AS invoiceNo,
            f.id AS feeId, f.description, f.student_id AS studentId
       FROM receipts r
       JOIN fees f ON f.id = r.fee_id
      WHERE r.id = ? AND f.student_id = ? AND r.voided_at IS NULL`,
    receiptId,
    studentId,
  );
}

/* ------------------------------------------------------------------ */
/* Calendar                                                            */
/* ------------------------------------------------------------------ */

export type CalendarItem = {
  id: string;
  source: "class" | "event";
  title: string;
  startsAt: string;
  endsAt: string | null;
  allDay: boolean;
  kind: string;
  location: string | null;
  status?: string;
};

export function calendarEventsFrom(
  from: string,
  to: string,
  audiences: string[],
): CalendarItem[] {
  if (audiences.length === 0) return [];
  const placeholders = audiences.map(() => "?").join(", ");
  return all<CalendarItem>(
    `SELECT id, 'event' AS source, title, starts_at AS startsAt, ends_at AS endsAt,
            all_day AS allDay, kind, location
       FROM calendar_events
      WHERE starts_at >= ? AND starts_at < ?
        AND audience IN (${placeholders})
      ORDER BY starts_at`,
    from,
    to,
    ...audiences,
  );
}

/* ------------------------------------------------------------------ */
/* Profile                                                             */
/* ------------------------------------------------------------------ */

/** Stable, human-readable student reference for printed documents. */
export function studentReference(studentId: string): string {
  return `SK-${studentId.replace(/-/g, "").slice(0, 6).toUpperCase()}`;
}

export type StudentProfile = {
  id: string;
  fullName: string;
  programme: string;
  level: string;
  joinedOn: string;
  dateOfBirth: string | null;
  guardianName: string | null;
  contactEmail: string | null;
  address: string | null;
  emergencyContact: string | null;
  timezone: string;
  status: string;
};

export function studentProfile(studentId: string): StudentProfile | undefined {
  return one<StudentProfile>(
    `SELECT id, full_name AS fullName, programme, level, joined_on AS joinedOn,
            date_of_birth AS dateOfBirth, guardian_name AS guardianName,
            contact_email AS contactEmail, address, emergency_contact AS emergencyContact,
            timezone, status
       FROM students WHERE id = ?`,
    studentId,
  );
}

export type AccountProfile = {
  email: string;
  phone: string | null;
  fullName: string;
  notificationEmail: number;
  notificationInApp: number;
  lastLoginAt: string | null;
};

export function accountProfile(userId: string): AccountProfile | undefined {
  return one<AccountProfile>(
    `SELECT email, phone, full_name AS fullName,
            notification_email AS notificationEmail,
            notification_in_app AS notificationInApp,
            last_login_at AS lastLoginAt
       FROM users WHERE id = ?`,
    userId,
  );
}

export { MINUTE };
