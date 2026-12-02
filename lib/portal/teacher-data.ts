import { all, one } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { calendarEventsFrom, type CalendarItem } from "@/lib/portal/student-data";

/**
 * Read queries for the Teacher Portal's teaching and assessment workflows.
 *
 * Every function takes a teacher id that the caller resolved from the signed-in
 * session (requireTeacherPortal / requireTeacherMutation). Each query scopes by
 * teacher_id in SQL, so a student, session, homework, submission or report id
 * supplied by the browser can never reach another teacher's records.
 *
 * Nothing here decides permissions; the guards do. The finance tables are
 * never queried from this module.
 */

/* ------------------------------------------------------------------ */
/* Classes and attendance                                             */
/* ------------------------------------------------------------------ */

export type TeacherSession = {
  id: string;
  startsAt: string;
  endsAt: string;
  topic: string | null;
  status: string;
  sessionType: string;
  location: string;
  meetingUrl: string | null;
  meetingProvider: string | null;
  courseId: string;
  courseTitle: string;
  studentId: string;
  studentName: string;
  attendanceId: string | null;
  attendanceStatus: string | null;
  attendanceNote: string | null;
  attendanceMarkedAt: string | null;
  attendanceMarkedBy: string | null;
};

const sessionColumns = `
  cs.id, cs.starts_at AS startsAt, cs.ends_at AS endsAt, cs.topic, cs.status,
  cs.session_type AS sessionType, cs.location,
  cs.meeting_url AS meetingUrl, cs.meeting_provider AS meetingProvider,
  cs.course_id AS courseId, c.title AS courseTitle,
  cs.student_id AS studentId, s.full_name AS studentName,
  a.id AS attendanceId, a.status AS attendanceStatus, a.note AS attendanceNote,
  a.marked_at AS attendanceMarkedAt, mu.full_name AS attendanceMarkedBy`;

const sessionJoins = `
  FROM class_sessions cs
  JOIN courses c ON c.id = cs.course_id
  JOIN students s ON s.id = cs.student_id
  LEFT JOIN attendance a
    ON a.session_id = cs.id AND a.student_id = cs.student_id
  LEFT JOIN users mu ON mu.id = COALESCE(a.updated_by_user_id, a.marked_by)`;

export function teacherSessions(
  teacherId: string,
  options: {
    from?: string;
    to?: string;
    limit?: number;
    order?: "asc" | "desc";
    includeCancelled?: boolean;
  } = {},
): TeacherSession[] {
  const params: (string | number)[] = [teacherId];
  let filter = "";
  if (options.from) {
    filter += " AND cs.starts_at >= ?";
    params.push(options.from);
  }
  if (options.to) {
    filter += " AND cs.starts_at < ?";
    params.push(options.to);
  }
  if (!options.includeCancelled) filter += " AND cs.status <> 'cancelled'";
  params.push(options.limit ?? 150);
  return all<TeacherSession>(
    `SELECT ${sessionColumns} ${sessionJoins}
      WHERE cs.teacher_id = ?${filter}
      ORDER BY cs.starts_at ${options.order === "desc" ? "DESC" : "ASC"}
      LIMIT ?`,
    ...params,
  );
}

/** One class, only when this teacher teaches it. */
export function teacherSession(
  teacherId: string,
  sessionId: string,
): TeacherSession | undefined {
  return one<TeacherSession>(
    `SELECT ${sessionColumns} ${sessionJoins}
      WHERE cs.teacher_id = ? AND cs.id = ?`,
    teacherId,
    sessionId,
  );
}

export function attendanceToMark(teacherId: string): TeacherSession[] {
  return all<TeacherSession>(
    `SELECT ${sessionColumns} ${sessionJoins}
      WHERE cs.teacher_id = ? AND cs.ends_at < ? AND cs.status <> 'cancelled'
        AND a.id IS NULL
      ORDER BY cs.starts_at DESC
      LIMIT 50`,
    teacherId,
    new Date().toISOString(),
  );
}

/* ------------------------------------------------------------------ */
/* Courses this teacher may set homework for                          */
/* ------------------------------------------------------------------ */

export type TeacherCourse = {
  id: string;
  title: string;
  level: string;
  instrument: string | null;
};

export function teacherCourses(teacherId: string): TeacherCourse[] {
  return all<TeacherCourse>(
    `SELECT c.id, c.title, c.level, c.instrument
       FROM courses c
      WHERE c.id IN (
        SELECT e.course_id
          FROM enrollments e
          JOIN teacher_students ts ON ts.student_id = e.student_id
         WHERE ts.teacher_id = ? AND e.status = 'active'
        UNION
        SELECT cs.course_id FROM class_sessions cs WHERE cs.teacher_id = ?
      )
      ORDER BY c.title`,
    teacherId,
    teacherId,
  );
}

export function teacherTeachesCourse(teacherId: string, courseId: string): boolean {
  return teacherCourses(teacherId).some((course) => course.id === courseId);
}

/* ------------------------------------------------------------------ */
/* Homework                                                            */
/* ------------------------------------------------------------------ */

export type TeacherHomeworkSummary = {
  id: string;
  title: string;
  instructions: string;
  studentInstructions: string | null;
  dueAt: string;
  issuedOn: string | null;
  createdAt: string;
  status: string;
  category: string | null;
  courseId: string;
  courseTitle: string;
  assignedCount: number;
  submittedCount: number;
  reviewedCount: number;
  overdueCount: number;
};

export function teacherHomeworkList(
  teacherId: string,
  options: { filter?: string; limit?: number } = {},
): TeacherHomeworkSummary[] {
  const now = new Date().toISOString();
  let having = "";
  if (options.filter === "review") {
    having = " HAVING SUM(CASE WHEN ha.status = 'submitted' THEN 1 ELSE 0 END) > 0";
  } else if (options.filter === "open") {
    having =
      " HAVING SUM(CASE WHEN ha.status = 'assigned' THEN 1 ELSE 0 END) > 0";
  }
  return all<TeacherHomeworkSummary>(
    `SELECT h.id, h.title, h.instructions,
            h.student_instructions AS studentInstructions,
            h.due_at AS dueAt, h.issued_on AS issuedOn, h.created_at AS createdAt,
            h.status, h.category, h.course_id AS courseId, c.title AS courseTitle,
            COUNT(ha.id) AS assignedCount,
            COALESCE(SUM(CASE WHEN ha.status = 'submitted' THEN 1 ELSE 0 END), 0) AS submittedCount,
            COALESCE(SUM(CASE WHEN ha.status = 'completed' THEN 1 ELSE 0 END), 0) AS reviewedCount,
            COALESCE(SUM(CASE WHEN ha.status = 'assigned' AND ha.due_at < ? THEN 1 ELSE 0 END), 0) AS overdueCount
       FROM homework h
       JOIN courses c ON c.id = h.course_id
       LEFT JOIN homework_assignments ha ON ha.homework_id = h.id
      WHERE h.teacher_id = ?
      GROUP BY h.id${having}
      ORDER BY h.created_at DESC
      LIMIT ?`,
    now,
    teacherId,
    options.limit ?? 60,
  );
}

/** One homework record, only when this teacher set it. */
export function teacherHomework(
  teacherId: string,
  homeworkId: string,
): TeacherHomeworkSummary | undefined {
  return one<TeacherHomeworkSummary>(
    `SELECT h.id, h.title, h.instructions,
            h.student_instructions AS studentInstructions,
            h.due_at AS dueAt, h.issued_on AS issuedOn, h.created_at AS createdAt,
            h.status, h.category, h.course_id AS courseId, c.title AS courseTitle,
            (SELECT COUNT(*) FROM homework_assignments ha
              WHERE ha.homework_id = h.id) AS assignedCount,
            (SELECT COUNT(*) FROM homework_assignments ha
              WHERE ha.homework_id = h.id AND ha.status = 'submitted') AS submittedCount,
            (SELECT COUNT(*) FROM homework_assignments ha
              WHERE ha.homework_id = h.id AND ha.status = 'completed') AS reviewedCount,
            (SELECT COUNT(*) FROM homework_assignments ha
              WHERE ha.homework_id = h.id AND ha.status = 'assigned'
                AND ha.due_at < ?) AS overdueCount
       FROM homework h
       JOIN courses c ON c.id = h.course_id
      WHERE h.id = ? AND h.teacher_id = ?`,
    new Date().toISOString(),
    homeworkId,
    teacherId,
  );
}

export type HomeworkAttachment = {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
};

export function homeworkAttachments(
  teacherId: string,
  homeworkId: string,
): HomeworkAttachment[] {
  return all<HomeworkAttachment>(
    `SELECT f.id, f.original_name AS name, f.mime_type AS mimeType,
            f.size_bytes AS sizeBytes
       FROM homework_files hf
       JOIN files f ON f.id = hf.file_id
       JOIN homework h ON h.id = hf.homework_id
      WHERE hf.homework_id = ? AND h.teacher_id = ?
      ORDER BY hf.sort_order, f.original_name`,
    homeworkId,
    teacherId,
  );
}

export type HomeworkLink = { id: string; label: string; url: string; kind: string };

export function homeworkLinks(
  teacherId: string,
  homeworkId: string,
): HomeworkLink[] {
  return all<HomeworkLink>(
    `SELECT hl.id, hl.label, hl.url, hl.kind
       FROM homework_links hl
       JOIN homework h ON h.id = hl.homework_id
      WHERE hl.homework_id = ? AND h.teacher_id = ?
      ORDER BY hl.sort_order, hl.label`,
    homeworkId,
    teacherId,
  );
}

export type SubmissionRow = {
  id: string;
  homeworkId: string;
  homeworkTitle: string;
  studentId: string;
  studentName: string;
  status: string;
  dueAt: string;
  submittedAt: string | null;
  submissionNote: string | null;
  submissionFileId: string | null;
  submissionFileName: string | null;
  submissionFileType: string | null;
  submissionFileSize: number | null;
  teacherComment: string | null;
  reviewedAt: string | null;
  completedAt: string | null;
};

const submissionColumns = `
  ha.id, ha.homework_id AS homeworkId, h.title AS homeworkTitle,
  ha.student_id AS studentId, s.full_name AS studentName,
  ha.status, ha.due_at AS dueAt, ha.submitted_at AS submittedAt,
  ha.submission_note AS submissionNote, ha.submission_file_id AS submissionFileId,
  f.original_name AS submissionFileName, f.mime_type AS submissionFileType,
  f.size_bytes AS submissionFileSize, ha.teacher_comment AS teacherComment,
  ha.reviewed_at AS reviewedAt, ha.completed_at AS completedAt`;

export function homeworkSubmissions(
  teacherId: string,
  homeworkId: string,
): SubmissionRow[] {
  return all<SubmissionRow>(
    `SELECT ${submissionColumns}
       FROM homework_assignments ha
       JOIN homework h ON h.id = ha.homework_id
       JOIN students s ON s.id = ha.student_id
       LEFT JOIN files f ON f.id = ha.submission_file_id
      WHERE ha.homework_id = ? AND h.teacher_id = ?
      ORDER BY s.full_name`,
    homeworkId,
    teacherId,
  );
}

/** One submission, only when it belongs to homework this teacher set. */
export function submissionForTeacher(
  teacherId: string,
  assignmentId: string,
): SubmissionRow | undefined {
  return one<SubmissionRow>(
    `SELECT ${submissionColumns}
       FROM homework_assignments ha
       JOIN homework h ON h.id = ha.homework_id
       JOIN students s ON s.id = ha.student_id
       LEFT JOIN files f ON f.id = ha.submission_file_id
      WHERE ha.id = ? AND h.teacher_id = ?`,
    assignmentId,
    teacherId,
  );
}

export function submissionInbox(
  teacherId: string,
  options: { filter?: "submitted" | "reviewed" | "all"; limit?: number } = {},
): SubmissionRow[] {
  const filter =
    options.filter === "reviewed"
      ? "AND ha.status = 'completed'"
      : options.filter === "all"
        ? ""
        : "AND ha.status = 'submitted'";
  return all<SubmissionRow>(
    `SELECT ${submissionColumns}
       FROM homework_assignments ha
       JOIN homework h ON h.id = ha.homework_id
       JOIN students s ON s.id = ha.student_id
       LEFT JOIN files f ON f.id = ha.submission_file_id
      WHERE h.teacher_id = ? ${filter}
        AND ha.submitted_at IS NOT NULL
      ORDER BY CASE WHEN ha.status = 'submitted' THEN 0 ELSE 1 END,
               ha.submitted_at DESC
      LIMIT ?`,
    teacherId,
    options.limit ?? 80,
  );
}

export function submissionInboxCounts(teacherId: string): {
  waiting: number;
  reviewed: number;
} {
  const row = one<{ waiting: number; reviewed: number }>(
    `SELECT
        COALESCE(SUM(CASE WHEN ha.status = 'submitted' THEN 1 ELSE 0 END), 0) AS waiting,
        COALESCE(SUM(CASE WHEN ha.status = 'completed' THEN 1 ELSE 0 END), 0) AS reviewed
       FROM homework_assignments ha
       JOIN homework h ON h.id = ha.homework_id
      WHERE h.teacher_id = ?`,
    teacherId,
  );
  return { waiting: row?.waiting ?? 0, reviewed: row?.reviewed ?? 0 };
}

/* ------------------------------------------------------------------ */
/* Progress observations (feedback: internal vs shared)               */
/* ------------------------------------------------------------------ */

export type ObservationRow = {
  id: string;
  studentId: string;
  studentName: string;
  observedOn: string | null;
  subject: string | null;
  body: string;
  visibility: "private" | "shared";
  createdAt: string;
};

export function observationsForStudent(
  teacherId: string,
  studentId: string,
  limit = 30,
): ObservationRow[] {
  return all<ObservationRow>(
    `SELECT f.id, f.student_id AS studentId, s.full_name AS studentName,
            f.observed_on AS observedOn, f.subject, f.body, f.visibility,
            f.created_at AS createdAt
       FROM feedback f
       JOIN students s ON s.id = f.student_id
      WHERE f.teacher_id = ? AND f.student_id = ?
      ORDER BY COALESCE(f.observed_on, substr(f.created_at, 1, 10)) DESC,
               f.created_at DESC
      LIMIT ?`,
    teacherId,
    studentId,
    limit,
  );
}

export function observationCounts(
  teacherId: string,
  studentId: string,
): { shared: number; internal: number } {
  const row = one<{ shared: number; internal: number }>(
    `SELECT
        COALESCE(SUM(CASE WHEN visibility = 'shared' THEN 1 ELSE 0 END), 0) AS shared,
        COALESCE(SUM(CASE WHEN visibility = 'private' THEN 1 ELSE 0 END), 0) AS internal
       FROM feedback
      WHERE teacher_id = ? AND student_id = ?`,
    teacherId,
    studentId,
  );
  return { shared: row?.shared ?? 0, internal: row?.internal ?? 0 };
}

/* ------------------------------------------------------------------ */
/* Progress report drafts                                             */
/* ------------------------------------------------------------------ */

export type TeacherReportRow = {
  id: string;
  studentId: string;
  studentName: string;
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
  reviewerName: string | null;
  publishedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  gradeCount: number;
};

const reportColumns = `
  r.id, r.student_id AS studentId, s.full_name AS studentName, r.kind,
  r.period_label AS periodLabel, r.quarter, r.period_start AS periodStart,
  r.period_end AS periodEnd, r.summary, r.strengths, r.focus,
  r.next_quarter_goals AS nextQuarterGoals,
  r.attendance_summary AS attendanceSummary, r.status,
  r.review_note AS reviewNote, r.reviewed_at AS reviewedAt,
  ru.full_name AS reviewerName,
  r.published_at AS publishedAt, r.created_at AS createdAt,
  r.updated_at AS updatedAt,
  (SELECT COUNT(*) FROM report_card_grades g WHERE g.report_id = r.id) AS gradeCount`;

export function teacherReports(
  teacherId: string,
  options: { filter?: string; limit?: number } = {},
): TeacherReportRow[] {
  const params: (string | number)[] = [teacherId];
  let filter = "";
  if (
    options.filter &&
    ["draft", "submitted", "returned", "published"].includes(options.filter)
  ) {
    filter = " AND r.status = ?";
    params.push(options.filter);
  }
  params.push(options.limit ?? 60);
  return all<TeacherReportRow>(
    `SELECT ${reportColumns}
       FROM progress_reports r
       JOIN students s ON s.id = r.student_id
       LEFT JOIN users ru ON ru.id = r.reviewed_by_user_id
      WHERE r.teacher_id = ?${filter}
      ORDER BY CASE r.status
                 WHEN 'returned' THEN 0 WHEN 'draft' THEN 1
                 WHEN 'submitted' THEN 2 ELSE 3 END,
               COALESCE(r.updated_at, r.created_at) DESC
      LIMIT ?`,
    ...params,
  );
}

/** One report, only when this teacher drafted it. */
export function teacherReport(
  teacherId: string,
  reportId: string,
): TeacherReportRow | undefined {
  return one<TeacherReportRow>(
    `SELECT ${reportColumns}
       FROM progress_reports r
       JOIN students s ON s.id = r.student_id
       LEFT JOIN users ru ON ru.id = r.reviewed_by_user_id
      WHERE r.id = ? AND r.teacher_id = ?`,
    reportId,
    teacherId,
  );
}

export function reportGradeRows(
  reportId: string,
): { category: string; grade: string; comment: string | null }[] {
  return all<{ category: string; grade: string; comment: string | null }>(
    `SELECT category, grade, comment FROM report_card_grades WHERE report_id = ?`,
    reportId,
  );
}

export type ReportRevisionRow = {
  id: string;
  revisionNo: number;
  note: string | null;
  createdAt: string;
  createdByName: string | null;
};

export function reportRevisions(reportId: string): ReportRevisionRow[] {
  return all<ReportRevisionRow>(
    `SELECT v.id, v.revision_no AS revisionNo, v.note, v.created_at AS createdAt,
            u.full_name AS createdByName
       FROM report_card_revisions v
       LEFT JOIN users u ON u.id = v.created_by_user_id
      WHERE v.report_id = ?
      ORDER BY v.revision_no DESC`,
    reportId,
  );
}

export function reportStatusCounts(teacherId: string): {
  draft: number;
  submitted: number;
  returned: number;
  published: number;
} {
  const rows = all<{ status: string; n: number }>(
    "SELECT status, COUNT(*) AS n FROM progress_reports WHERE teacher_id = ? GROUP BY status",
    teacherId,
  );
  const get = (status: string) => rows.find((row) => row.status === status)?.n ?? 0;
  return {
    draft: get("draft"),
    submitted: get("submitted"),
    returned: get("returned"),
    published: get("published"),
  };
}

/* ------------------------------------------------------------------ */
/* Timetable, calendar and derived notifications                      */
/* ------------------------------------------------------------------ */

export function teacherCalendar(
  teacherId: string,
  from: string,
  to: string,
): CalendarItem[] {
  const classes: CalendarItem[] = teacherSessions(teacherId, {
    from,
    to,
    limit: 200,
    includeCancelled: true,
  }).map((session) => ({
    id: session.id,
    source: "class",
    title: `${session.courseTitle} · ${session.studentName}`,
    startsAt: session.startsAt,
    endsAt: session.endsAt,
    allDay: false,
    kind: "class",
    location: session.location,
    status: session.status,
  }));

  return [...classes, ...calendarEventsFrom(from, to, ["all", "teachers"])].sort(
    (a, b) => a.startsAt.localeCompare(b.startsAt),
  );
}

export type TeacherNotificationItem = {
  id: string;
  kind: "submission" | "report" | "class" | "homework";
  title: string;
  body: string | null;
  href: string;
  createdAt: string;
};

/**
 * Notifications for a teacher are derived from live academy records rather
 * than materialised, so they cannot drift from the underlying work.
 */
export function teacherNotificationFeed(teacherId: string): TeacherNotificationItem[] {
  const items: TeacherNotificationItem[] = [];

  for (const row of submissionInbox(teacherId, { filter: "submitted", limit: 12 })) {
    items.push({
      id: `submission-${row.id}`,
      kind: "submission",
      title: `${row.studentName} submitted ${row.homeworkTitle}`,
      body: row.submittedAt ? `Submitted ${formatDateTime(row.submittedAt)}` : null,
      href: `/portal/teacher/homework/${row.homeworkId}`,
      createdAt: row.submittedAt ?? new Date().toISOString(),
    });
  }

  for (const report of teacherReports(teacherId, { filter: "returned", limit: 10 })) {
    items.push({
      id: `report-${report.id}`,
      kind: "report",
      title: `Report returned: ${report.periodLabel}`,
      body: `${report.studentName}${report.reviewNote ? ` · ${report.reviewNote}` : ""}`,
      href: `/portal/teacher/reports/${report.id}`,
      createdAt: report.reviewedAt ?? report.updatedAt ?? new Date().toISOString(),
    });
  }

  for (const homework of teacherHomeworkList(teacherId, { filter: "review", limit: 10 })) {
    items.push({
      id: `homework-${homework.id}`,
      kind: "homework",
      title: `${homework.submittedCount} submission${
        homework.submittedCount === 1 ? "" : "s"
      } to review`,
      body: homework.title,
      href: `/portal/teacher/homework/${homework.id}`,
      createdAt: homework.dueAt,
    });
  }

  return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
