import { all, one } from "@/lib/db";

/**
 * Read-only queries for Admin homework oversight.
 *
 * Homework is created and reviewed by teachers, so this module never writes:
 * it lists every teacher's assignments for the academy, with the same
 * submission states the Teacher Portal shows. Reusing the teacher tables and
 * statuses keeps one source of truth for what "open", "submitted" and
 * "reviewed" mean.
 */

export const HOME_WORK_FILTERS = ["all", "open", "review", "overdue"] as const;
export type HomeworkFilter = (typeof HOME_WORK_FILTERS)[number];

export type AdminHomeworkRow = {
  id: string;
  title: string;
  courseId: string;
  courseTitle: string;
  teacherId: string;
  teacherName: string;
  category: string | null;
  status: string;
  dueAt: string;
  issuedOn: string | null;
  createdAt: string;
  instructions: string;
  studentInstructions: string | null;
  assignedCount: number;
  submittedCount: number;
  reviewedCount: number;
  overdueCount: number;
};

const homeworkColumns = `
  h.id, h.title, h.course_id AS courseId, c.title AS courseTitle,
  h.teacher_id AS teacherId, tu.full_name AS teacherName,
  h.category, h.status, h.due_at AS dueAt, h.issued_on AS issuedOn,
  h.created_at AS createdAt, h.instructions,
  h.student_instructions AS studentInstructions`;

const homeworkJoins = `
  FROM homework h
  JOIN courses c ON c.id = h.course_id
  JOIN teachers t ON t.id = h.teacher_id
  JOIN users tu ON tu.id = t.user_id`;

const countColumns = `
  COUNT(ha.id) AS assignedCount,
  COALESCE(SUM(CASE WHEN ha.status = 'submitted' THEN 1 ELSE 0 END), 0) AS submittedCount,
  COALESCE(SUM(CASE WHEN ha.status = 'completed' THEN 1 ELSE 0 END), 0) AS reviewedCount,
  COALESCE(SUM(CASE WHEN ha.status = 'assigned' AND ha.due_at < ? THEN 1 ELSE 0 END), 0) AS overdueCount`;

export function listAdminHomework(
  options: {
    q?: string;
    teacherId?: string;
    courseId?: string;
    filter?: string;
    limit?: number;
  } = {},
): AdminHomeworkRow[] {
  const now = new Date().toISOString();
  const params: (string | number)[] = [now];
  let where = "";
  let having = "";

  if (options.q) {
    where +=
      " AND (lower(h.title) LIKE ? OR lower(tu.full_name) LIKE ? OR lower(c.title) LIKE ?)";
    const like = `%${options.q.toLowerCase()}%`;
    params.push(like, like, like);
  }
  if (options.teacherId) {
    where += " AND h.teacher_id = ?";
    params.push(options.teacherId);
  }
  if (options.courseId) {
    where += " AND h.course_id = ?";
    params.push(options.courseId);
  }

  if (options.filter === "open") {
    having = " HAVING SUM(CASE WHEN ha.status = 'assigned' THEN 1 ELSE 0 END) > 0";
  } else if (options.filter === "review") {
    having = " HAVING SUM(CASE WHEN ha.status = 'submitted' THEN 1 ELSE 0 END) > 0";
  } else if (options.filter === "overdue") {
    having =
      " HAVING SUM(CASE WHEN ha.status = 'assigned' AND ha.due_at < ? THEN 1 ELSE 0 END) > 0";
    params.push(now);
  }

  params.push(options.limit ?? 200);

  return all<AdminHomeworkRow>(
    `SELECT ${homeworkColumns}, ${countColumns}
       ${homeworkJoins}
       LEFT JOIN homework_assignments ha ON ha.homework_id = h.id
      WHERE 1 = 1${where}
      GROUP BY h.id${having}
      ORDER BY h.created_at DESC
      LIMIT ?`,
    ...params,
  );
}

export function adminHomework(homeworkId: string): AdminHomeworkRow | undefined {
  return one<AdminHomeworkRow>(
    `SELECT ${homeworkColumns},
            (SELECT COUNT(*) FROM homework_assignments ha
              WHERE ha.homework_id = h.id) AS assignedCount,
            (SELECT COUNT(*) FROM homework_assignments ha
              WHERE ha.homework_id = h.id AND ha.status = 'submitted') AS submittedCount,
            (SELECT COUNT(*) FROM homework_assignments ha
              WHERE ha.homework_id = h.id AND ha.status = 'completed') AS reviewedCount,
            (SELECT COUNT(*) FROM homework_assignments ha
              WHERE ha.homework_id = h.id AND ha.status = 'assigned'
                AND ha.due_at < ?) AS overdueCount
       ${homeworkJoins}
      WHERE h.id = ?`,
    new Date().toISOString(),
    homeworkId,
  );
}

export function adminHomeworkCounts(): {
  total: number;
  awaitingReview: number;
  overdue: number;
  reviewed: number;
} {
  const now = new Date().toISOString();
  const row = one<{
    total: number;
    awaitingReview: number;
    overdue: number;
    reviewed: number;
  }>(
    `SELECT COUNT(DISTINCT h.id) AS total,
            COALESCE(SUM(CASE WHEN ha.status = 'submitted' THEN 1 ELSE 0 END), 0) AS awaitingReview,
            COALESCE(SUM(CASE WHEN ha.status = 'assigned' AND ha.due_at < ? THEN 1 ELSE 0 END), 0) AS overdue,
            COALESCE(SUM(CASE WHEN ha.status = 'completed' THEN 1 ELSE 0 END), 0) AS reviewed
       FROM homework h
       LEFT JOIN homework_assignments ha ON ha.homework_id = h.id`,
    now,
  );
  return {
    total: row?.total ?? 0,
    awaitingReview: row?.awaitingReview ?? 0,
    overdue: row?.overdue ?? 0,
    reviewed: row?.reviewed ?? 0,
  };
}

export function adminHomeworkFilterOptions(): {
  teachers: { id: string; name: string }[];
  courses: { id: string; title: string }[];
} {
  return {
    teachers: all<{ id: string; name: string }>(
      `SELECT t.id, u.full_name AS name
         FROM teachers t JOIN users u ON u.id = t.user_id
        WHERE u.deactivated_at IS NULL
        ORDER BY u.full_name`,
    ),
    courses: all<{ id: string; title: string }>(
      "SELECT id, title FROM courses ORDER BY is_active DESC, sort_order, title",
    ),
  };
}

export type AdminHomeworkAssignment = {
  id: string;
  studentId: string;
  studentName: string;
  status: string;
  dueAt: string | null;
  submittedAt: string | null;
  submissionNote: string | null;
  submissionFileId: string | null;
  submissionFileName: string | null;
  teacherComment: string | null;
  reviewedAt: string | null;
};

export function adminHomeworkAssignments(
  homeworkId: string,
): AdminHomeworkAssignment[] {
  return all<AdminHomeworkAssignment>(
    `SELECT ha.id, ha.student_id AS studentId, s.full_name AS studentName,
            ha.status, ha.due_at AS dueAt, ha.submitted_at AS submittedAt,
            ha.submission_note AS submissionNote,
            ha.submission_file_id AS submissionFileId,
            f.original_name AS submissionFileName,
            ha.teacher_comment AS teacherComment, ha.reviewed_at AS reviewedAt
       FROM homework_assignments ha
       JOIN students s ON s.id = ha.student_id
       LEFT JOIN files f ON f.id = ha.submission_file_id
      WHERE ha.homework_id = ?
      ORDER BY s.full_name`,
    homeworkId,
  );
}

export function adminHomeworkAttachments(
  homeworkId: string,
): { id: string; name: string; sizeBytes: number }[] {
  return all<{ id: string; name: string; sizeBytes: number }>(
    `SELECT f.id, f.original_name AS name, f.size_bytes AS sizeBytes
       FROM homework_files hf
       JOIN files f ON f.id = hf.file_id
      WHERE hf.homework_id = ?
      ORDER BY hf.sort_order, f.original_name`,
    homeworkId,
  );
}

export function adminHomeworkLinks(
  homeworkId: string,
): { id: string; label: string; url: string }[] {
  return all<{ id: string; label: string; url: string }>(
    `SELECT id, label, url
       FROM homework_links
      WHERE homework_id = ?
      ORDER BY sort_order, label`,
    homeworkId,
  );
}
