import { randomUUID } from "node:crypto";
import { teacherCanAccessStudent } from "@/lib/auth";
import { one, run, transaction } from "@/lib/db";
import { gradeOrder, reportCategories, type ReportCategory } from "@/lib/portal/grades";
import { recordAudit } from "@/lib/portal/audit";
import {
  homeworkCategories,
  observationCategories,
  observationCategoryLabels,
} from "@/lib/portal/teacher-messages";
import { teacherTeachesCourse } from "@/lib/portal/teacher-data";
import { recordReportReviewEvent } from "@/lib/portal/report-review";
import { appendRevision } from "@/lib/portal/report-snapshot";
import { storeUpload, UploadError } from "@/lib/portal/uploads";

/**
 * Server-side writes for the Teacher Portal.
 *
 * Every function receives the teacher id resolved from the session and repeats
 * the ownership check in SQL. A failed check returns a code the route turns
 * into a redirect; nothing is written. All identifiers are bound parameters.
 */

type Failure = { error: string };
type Success<T = object> = { ok: true } & T;

const ATTENDANCE_STATUSES = ["present", "late", "absent", "excused"] as const;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MAX_FILE_BYTES_LABEL = "50 MB";

function validDate(value: string): boolean {
  if (!DATE_PATTERN.test(value)) return false;
  const parsed = new Date(`${value}T12:00:00+05:30`);
  return !Number.isNaN(parsed.getTime());
}

/* ------------------------------------------------------------------ */
/* Attendance                                                          */
/* ------------------------------------------------------------------ */

export function markAttendance(input: {
  actorUserId: string;
  teacherId: string;
  sessionId: string;
  status: string;
  note: string;
}): Success<{ corrected: boolean }> | Failure {
  if (!ATTENDANCE_STATUSES.includes(input.status as (typeof ATTENDANCE_STATUSES)[number])) {
    return { error: "status" };
  }
  if (input.note.length > 500) return { error: "note" };

  // Ownership and existence are one check: the class must be on this
  // teacher's timetable. A session id from elsewhere simply does not resolve.
  const session = one<{
    id: string;
    student_id: string;
    status: string;
    starts_at: string;
  }>(
    `SELECT id, student_id, status, starts_at
       FROM class_sessions
      WHERE id = ? AND teacher_id = ?`,
    input.sessionId,
    input.teacherId,
  );
  if (!session) return { error: "session" };
  if (session.status === "cancelled") return { error: "cancelled" };
  if (new Date(session.starts_at).getTime() > Date.now()) return { error: "future" };
  if (!teacherCanAccessStudent(input.teacherId, session.student_id)) {
    return { error: "student" };
  }

  const existing = one<{ id: string; status: string }>(
    "SELECT id, status FROM attendance WHERE session_id = ? AND student_id = ?",
    session.id,
    session.student_id,
  );
  const now = new Date().toISOString();
  const note = input.note.trim() ? input.note.trim() : null;

  if (existing) {
    run(
      `UPDATE attendance
          SET status = ?, note = ?, updated_at = ?, updated_by_user_id = ?
        WHERE id = ?`,
      input.status,
      note,
      now,
      input.actorUserId,
      existing.id,
    );
    recordAudit({
      actorUserId: input.actorUserId,
      action: "attendance.correct",
      entity: "attendance",
      entityId: existing.id,
      detail: `${existing.status} → ${input.status}`,
    });
    return { ok: true, corrected: true };
  }

  const id = randomUUID();
  try {
    run(
      `INSERT INTO attendance
         (id, session_id, student_id, status, note, marked_by, marked_at,
          updated_at, updated_by_user_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      session.id,
      session.student_id,
      input.status,
      note,
      input.actorUserId,
      now,
      now,
      input.actorUserId,
    );
  } catch {
    // The UNIQUE(session_id, student_id) constraint is the final guard against
    // a duplicate that arrived between the read above and this insert.
    return { error: "exists" };
  }

  recordAudit({
    actorUserId: input.actorUserId,
    action: "attendance.mark",
    entity: "attendance",
    entityId: id,
    detail: input.status,
  });
  return { ok: true, corrected: false };
}

/* ------------------------------------------------------------------ */
/* Homework creation                                                   */
/* ------------------------------------------------------------------ */

export type HomeworkInput = {
  actorUserId: string;
  teacherId: string;
  courseId: string;
  title: string;
  instructions: string;
  studentInstructions: string;
  category: string;
  issuedOn: string;
  dueOn: string;
  studentIds: string[];
  files: File[];
};

export async function createHomework(
  input: HomeworkInput,
): Promise<Success<{ homeworkId: string; assigned: number }> | Failure> {
  const title = input.title.trim();
  const instructions = input.instructions.trim();
  const studentInstructions = input.studentInstructions.trim();
  const category = input.category.trim();

  if (title.length < 3 || title.length > 140) return { error: "title" };
  if (instructions.length < 5 || instructions.length > 5000) return { error: "instructions" };
  if (studentInstructions.length > 2000) return { error: "long" };
  if (!validDate(input.issuedOn) || !validDate(input.dueOn)) return { error: "due" };
  if (input.dueOn < input.issuedOn) return { error: "due" };

  const allowedCategories: string[] = homeworkCategories.map((entry) => entry.key);
  if (category && !allowedCategories.includes(category)) {
    return { error: "category" };
  }

  if (!teacherTeachesCourse(input.teacherId, input.courseId)) {
    return { error: "course" };
  }

  const studentIds = [...new Set(input.studentIds.filter(Boolean))];
  if (studentIds.length === 0) return { error: "students" };
  if (!studentIds.every((id) => teacherCanAccessStudent(input.teacherId, id))) {
    return { error: "student" };
  }

  if (input.files.length > 3) return { error: "file" };

  const storedFiles: { id: string }[] = [];
  for (const file of input.files) {
    if (!(file instanceof File) || file.size === 0) continue;
    try {
      const stored = await storeUpload({
        file,
        uploadedByUserId: input.actorUserId,
        purpose: "resource",
        studentId: null,
        teacherId: input.teacherId,
        visibility: "course",
      });
      storedFiles.push({ id: stored.id });
    } catch (error) {
      if (error instanceof UploadError) return { error: "file" };
      throw error;
    }
  }

  const homeworkId = randomUUID();
  const now = new Date().toISOString();
  // Due dates are stored as the end of the chosen day in academy time.
  const dueAt = new Date(`${input.dueOn}T23:59:00+05:30`).toISOString();

  transaction(() => {
    run(
      `INSERT INTO homework
         (id, course_id, teacher_id, title, instructions, due_at, created_at,
          student_instructions, status, updated_at, category, issued_on)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'published', ?, ?, ?)`,
      homeworkId,
      input.courseId,
      input.teacherId,
      title,
      instructions,
      dueAt,
      now,
      studentInstructions || null,
      now,
      category || null,
      input.issuedOn,
    );

    for (const studentId of studentIds) {
      run(
        `INSERT INTO homework_assignments
           (id, homework_id, student_id, status, due_at)
         VALUES (?, ?, ?, 'assigned', ?)`,
        randomUUID(),
        homeworkId,
        studentId,
        dueAt,
      );
    }

    storedFiles.forEach((file, index) => {
      run(
        `INSERT INTO homework_files (homework_id, file_id, label, sort_order)
         VALUES (?, ?, ?, ?)`,
        homeworkId,
        file.id,
        null,
        index,
      );
    });
  });

  recordAudit({
    actorUserId: input.actorUserId,
    action: "homework.create",
    entity: "homework",
    entityId: homeworkId,
    detail: `${studentIds.length} student(s), ${storedFiles.length} file(s)`,
  });

  return { ok: true, homeworkId, assigned: studentIds.length };
}

/* ------------------------------------------------------------------ */
/* Submission review                                                   */
/* ------------------------------------------------------------------ */

export function reviewSubmission(input: {
  actorUserId: string;
  teacherId: string;
  assignmentId: string;
  action: string;
  comment: string;
}): Success<{ status: string }> | Failure {
  const action = input.action === "return" ? "return" : "review";
  const comment = input.comment.trim();
  if (comment.length < 2 || comment.length > 2000) return { error: "comment" };

  const row = one<{ id: string; status: string; student_id: string }>(
    `SELECT ha.id, ha.status, ha.student_id
       FROM homework_assignments ha
       JOIN homework h ON h.id = ha.homework_id
      WHERE ha.id = ? AND h.teacher_id = ?`,
    input.assignmentId,
    input.teacherId,
  );
  if (!row) return { error: "not_found" };
  if (row.status !== "submitted") return { error: "submission" };
  if (!teacherCanAccessStudent(input.teacherId, row.student_id)) {
    return { error: "student" };
  }

  const now = new Date().toISOString();
  if (action === "return") {
    run(
      `UPDATE homework_assignments
          SET status = 'assigned', teacher_comment = ?, reviewed_at = ?,
              reviewed_by_user_id = ?, completed_at = NULL
        WHERE id = ?`,
      comment,
      now,
      input.actorUserId,
      row.id,
    );
    recordAudit({
      actorUserId: input.actorUserId,
      action: "homework.return",
      entity: "homework_assignments",
      entityId: row.id,
      detail: "returned for rework",
    });
    return { ok: true, status: "assigned" };
  }

  run(
    `UPDATE homework_assignments
        SET status = 'completed', teacher_comment = ?, reviewed_at = ?,
            reviewed_by_user_id = ?, completed_at = ?
      WHERE id = ?`,
    comment,
    now,
    input.actorUserId,
    now,
    row.id,
  );
  recordAudit({
    actorUserId: input.actorUserId,
    action: "homework.review",
    entity: "homework_assignments",
    entityId: row.id,
    detail: "reviewed and completed",
  });
  return { ok: true, status: "completed" };
}

/* ------------------------------------------------------------------ */
/* Progress observations                                              */
/* ------------------------------------------------------------------ */

export function createObservation(input: {
  actorUserId: string;
  teacherId: string;
  studentId: string;
  observedOn: string;
  category: string;
  body: string;
  visibility: string;
}): Success<{ shared: boolean }> | Failure {
  if (!teacherCanAccessStudent(input.teacherId, input.studentId)) {
    return { error: "student" };
  }
  if (!validDate(input.observedOn)) return { error: "observed" };
  if (input.observedOn > new Date().toISOString().slice(0, 10)) {
    return { error: "observed" };
  }
  const allowed: string[] = observationCategories.map((entry) => entry.key);
  if (!allowed.includes(input.category)) return { error: "category" };
  if (input.visibility !== "private" && input.visibility !== "shared") {
    return { error: "visibility" };
  }
  const body = input.body.trim();
  if (body.length < 3 || body.length > 4000) return { error: "observation" };

  const id = randomUUID();
  const now = new Date().toISOString();
  run(
    `INSERT INTO feedback
       (id, student_id, teacher_id, session_id, kind, body, created_at,
        visibility, subject, observed_on, updated_at)
     VALUES (?, ?, ?, NULL, 'feedback', ?, ?, ?, ?, ?, ?)`,
    id,
    input.studentId,
    input.teacherId,
    body,
    now,
    input.visibility,
    observationCategoryLabels[input.category] ?? "Observation",
    input.observedOn,
    now,
  );

  recordAudit({
    actorUserId: input.actorUserId,
    action: "observation.create",
    entity: "feedback",
    entityId: id,
    detail: input.visibility,
  });

  return { ok: true, shared: input.visibility === "shared" };
}

/* ------------------------------------------------------------------ */
/* Progress report drafts                                             */
/* ------------------------------------------------------------------ */

export type ReportGradeInput = { category: string; grade: string; comment: string };

export type ReportFields = {
  studentId: string;
  kind: string;
  periodLabel: string;
  quarter: string;
  periodStart: string;
  periodEnd: string;
  summary: string;
  strengths: string;
  focus: string;
  nextQuarterGoals: string;
  attendanceSummary: string;
  grades: ReportGradeInput[];
};

type CleanReport = {
  kind: "monthly" | "quarterly";
  periodLabel: string;
  quarter: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  summary: string;
  strengths: string | null;
  focus: string | null;
  nextQuarterGoals: string | null;
  attendanceSummary: string | null;
  grades: { category: ReportCategory; grade: string; comment: string | null }[];
};

function cleanReportFields(
  fields: ReportFields,
  options: { requireComplete: boolean },
): { ok: true; value: CleanReport } | Failure {
  if (fields.kind !== "monthly" && fields.kind !== "quarterly") {
    return { error: "kind" };
  }
  const periodLabel = fields.periodLabel.trim();
  if (periodLabel.length < 3 || periodLabel.length > 80) return { error: "period" };

  const quarter = fields.quarter.trim().slice(0, 40);
  const shortFields: [string, number, string][] = [
    [fields.summary, 6000, "long"],
    [fields.strengths, 4000, "long"],
    [fields.focus, 4000, "long"],
    [fields.nextQuarterGoals, 4000, "long"],
    [fields.attendanceSummary, 4000, "long"],
  ];
  for (const [value, max, code] of shortFields) {
    if (value.trim().length > max) return { error: code };
  }

  const periodStart = fields.periodStart.trim();
  const periodEnd = fields.periodEnd.trim();
  if (periodStart && !validDate(periodStart)) return { error: "period" };
  if (periodEnd && !validDate(periodEnd)) return { error: "period" };
  if (periodStart && periodEnd && periodEnd < periodStart) {
    return { error: "period" };
  }

  const categoryKeys = reportCategories.map((entry) => entry.key);
  const provided = new Map<string, ReportGradeInput>();
  for (const row of fields.grades) {
    if (!categoryKeys.includes(row.category as ReportCategory)) continue;
    const comment = row.comment.trim();
    if (comment.length > 1000) return { error: "long" };
    if (!row.grade) continue;
    if (!gradeOrder.includes(row.grade as (typeof gradeOrder)[number])) {
      return { error: "grade" };
    }
    provided.set(row.category, { ...row, comment });
  }

  if (options.requireComplete) {
    const missing = categoryKeys.some((key) => !provided.has(key));
    if (missing) return { error: "grades" };
    if (fields.summary.trim().length < 10) return { error: "summary" };
  }

  return {
    ok: true,
    value: {
      kind: fields.kind,
      periodLabel,
      quarter: quarter || null,
      periodStart: periodStart || null,
      periodEnd: periodEnd || null,
      summary: fields.summary.trim(),
      strengths: fields.strengths.trim() || null,
      focus: fields.focus.trim() || null,
      nextQuarterGoals: fields.nextQuarterGoals.trim() || null,
      attendanceSummary: fields.attendanceSummary.trim() || null,
      grades: reportCategories
        .filter((entry) => provided.has(entry.key))
        .map((entry) => {
          const row = provided.get(entry.key)!;
          return {
            category: entry.key,
            grade: row.grade,
            comment: row.comment || null,
          };
        }),
    },
  };
}

function writeGrades(
  reportId: string,
  grades: CleanReport["grades"],
): void {
  run("DELETE FROM report_card_grades WHERE report_id = ?", reportId);
  const now = new Date().toISOString();
  for (const row of grades) {
    run(
      `INSERT INTO report_card_grades
         (id, report_id, category, grade, comment, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      randomUUID(),
      reportId,
      row.category,
      row.grade,
      row.comment,
      now,
      now,
    );
  }
}

export function createReport(input: {
  actorUserId: string;
  teacherId: string;
  fields: ReportFields;
}): Success<{ reportId: string }> | Failure {
  const { fields } = input;
  if (!teacherCanAccessStudent(input.teacherId, fields.studentId)) {
    return { error: "student" };
  }

  const clean = cleanReportFields(fields, { requireComplete: false });
  if ("error" in clean) return clean;

  const duplicate = one<{ id: string }>(
    `SELECT id FROM progress_reports
      WHERE teacher_id = ? AND student_id = ? AND kind = ? AND period_label = ?
        AND status IN ('draft', 'submitted', 'returned')
      LIMIT 1`,
    input.teacherId,
    fields.studentId,
    clean.value.kind,
    clean.value.periodLabel,
  );
  if (duplicate) return { error: "duplicate" };

  const reportId = randomUUID();
  const now = new Date().toISOString();

  transaction(() => {
    run(
      `INSERT INTO progress_reports
         (id, student_id, teacher_id, kind, period_label, quarter, period_start,
          period_end, summary, strengths, focus, next_quarter_goals,
          attendance_summary, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?)`,
      reportId,
      fields.studentId,
      input.teacherId,
      clean.value.kind,
      clean.value.periodLabel,
      clean.value.quarter,
      clean.value.periodStart,
      clean.value.periodEnd,
      clean.value.summary,
      clean.value.strengths,
      clean.value.focus,
      clean.value.nextQuarterGoals,
      clean.value.attendanceSummary,
      now,
      now,
    );
    writeGrades(reportId, clean.value.grades);
  });

  recordAudit({
    actorUserId: input.actorUserId,
    action: "report.create",
    entity: "progress_reports",
    entityId: reportId,
    detail: `${clean.value.periodLabel} draft`,
  });

  return { ok: true, reportId };
}

export function updateReport(input: {
  actorUserId: string;
  teacherId: string;
  reportId: string;
  action: "save" | "submit";
  fields: ReportFields;
}): Success<{ submitted: boolean }> | Failure {
  const report = one<{ id: string; status: string; student_id: string }>(
    "SELECT id, status, student_id FROM progress_reports WHERE id = ? AND teacher_id = ?",
    input.reportId,
    input.teacherId,
  );
  if (!report) return { error: "report" };
  if (report.status === "published") return { error: "published" };
  if (report.status === "submitted") return { error: "locked" };
  if (!teacherCanAccessStudent(input.teacherId, report.student_id)) {
    return { error: "student" };
  }

  const submit = input.action === "submit";
  const clean = cleanReportFields(
    { ...input.fields, studentId: report.student_id },
    { requireComplete: submit },
  );
  if ("error" in clean) return clean;

  const now = new Date().toISOString();

  const conflict = transaction((): Failure | null => {
    // Claiming the write with the editable states makes a duplicate form post
    // (two submits racing each other) lose cleanly instead of colliding with
    // the revision number's UNIQUE constraint.
    const changed = run(
      `UPDATE progress_reports
          SET kind = ?, period_label = ?, quarter = ?, period_start = ?, period_end = ?,
              summary = ?, strengths = ?, focus = ?, next_quarter_goals = ?,
              attendance_summary = ?, updated_at = ?
        WHERE id = ? AND teacher_id = ? AND status IN ('draft', 'returned')`,
      clean.value.kind,
      clean.value.periodLabel,
      clean.value.quarter,
      clean.value.periodStart,
      clean.value.periodEnd,
      clean.value.summary,
      clean.value.strengths,
      clean.value.focus,
      clean.value.nextQuarterGoals,
      clean.value.attendanceSummary,
      now,
      report.id,
      input.teacherId,
    );
    if (Number(changed.changes) === 0) return { error: "changed" };
    writeGrades(report.id, clean.value.grades);

    if (submit) {
      // The snapshot describes the state this revision moves to. It is built
      // before the row is updated, with the submitted state supplied
      // explicitly, and keeps the return note it was revised from.
      const revisionNo = appendRevision({
        reportId: report.id,
        actorUserId: input.actorUserId,
        note:
          report.status === "returned"
            ? "Revised after academy review"
            : "Submitted for review",
        nextState: { status: "submitted" },
        clearReview: true,
        createdAt: now,
      });
      // The report moves forward, so the current return's note and any earlier
      // publication are cleared from the row. They stay in
      // report_review_events, report_publication_events and the snapshot above,
      // which is what keeps earlier reviews and publications readable.
      run(
        `UPDATE progress_reports
            SET status = 'submitted', review_note = NULL, reviewed_at = NULL,
                reviewed_by_user_id = NULL, published_at = NULL,
                published_by_user_id = NULL, updated_at = ?
          WHERE id = ? AND status IN ('draft', 'returned')`,
        now,
        report.id,
      );

      if (report.status === "returned") {
        recordReportReviewEvent({
          reportId: report.id,
          action: "resubmitted",
          note: null,
          revisionNo,
          actorUserId: input.actorUserId,
          createdAt: now,
        });
      }
    }

    return null;
  });
  if (conflict) return conflict;

  recordAudit({
    actorUserId: input.actorUserId,
    action: submit ? "report.submit" : "report.save",
    entity: "progress_reports",
    entityId: report.id,
    detail: `${clean.value.periodLabel}${submit ? " submitted for review" : " draft saved"}`,
  });

  return { ok: true, submitted: submit };
}

export const uploadGuidance = `PDF, image, MP3/M4A or MP4/WebM, up to ${MAX_FILE_BYTES_LABEL} each (3 files).`;
