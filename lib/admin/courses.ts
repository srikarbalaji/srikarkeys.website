import { randomUUID } from "node:crypto";
import { all, one, run, transaction } from "@/lib/db";
import { recordAudit } from "@/lib/portal/audit";

/**
 * Read and write queries for Admin course management.
 *
 * Nothing here decides permissions: every caller has already passed
 * requireAdminPortal / requireAdminMutation. Courses are never deleted —
 * enrolment and class history must survive — they are deactivated instead.
 */

export type AdminCourseRow = {
  id: string;
  slug: string;
  title: string;
  level: string;
  instrument: string | null;
  description: string | null;
  durationMinutes: number;
  feePaise: number;
  isActive: number;
  sortOrder: number;
  activeEnrollments: number;
  totalEnrollments: number;
  teachers: string | null;
};

const courseColumns = `
  c.id, c.slug, c.title, c.level, c.instrument, c.description,
  c.duration_minutes AS durationMinutes, c.fee_paise AS feePaise,
  c.is_active AS isActive, c.sort_order AS sortOrder,
  (SELECT COUNT(*) FROM enrollments e
    WHERE e.course_id = c.id AND e.status = 'active') AS activeEnrollments,
  (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) AS totalEnrollments,
  (SELECT group_concat(DISTINCT u.full_name)
     FROM teachers t JOIN users u ON u.id = t.user_id
    WHERE t.id IN (
      SELECT e.teacher_id FROM enrollments e
       WHERE e.course_id = c.id AND e.teacher_id IS NOT NULL
      UNION
      SELECT cs.teacher_id FROM class_sessions cs WHERE cs.course_id = c.id
    )) AS teachers`;

export function listAdminCourses(
  options: { q?: string; status?: string } = {},
): AdminCourseRow[] {
  const params: string[] = [];
  let filter = "";
  if (options.q) {
    filter +=
      " AND (lower(c.title) LIKE ? OR lower(c.slug) LIKE ? OR lower(coalesce(c.description,'')) LIKE ? OR lower(coalesce(c.instrument,'')) LIKE ? OR lower(c.level) LIKE ?)";
    const like = `%${options.q.toLowerCase()}%`;
    params.push(like, like, like, like, like);
  }
  if (options.status === "active") filter += " AND c.is_active = 1";
  if (options.status === "inactive") filter += " AND c.is_active = 0";

  return all<AdminCourseRow>(
    `SELECT ${courseColumns}
       FROM courses c
      WHERE 1 = 1${filter}
      ORDER BY c.is_active DESC, c.sort_order, c.title`,
    ...params,
  );
}

export function adminCourse(courseId: string): AdminCourseRow | undefined {
  return one<AdminCourseRow>(
    `SELECT ${courseColumns} FROM courses c WHERE c.id = ?`,
    courseId,
  );
}

export type CourseEnrollment = {
  id: string;
  studentId: string;
  studentName: string;
  level: string;
  startedOn: string;
  status: string;
  teacherName: string | null;
};

export function courseEnrollments(courseId: string): CourseEnrollment[] {
  return all<CourseEnrollment>(
    `SELECT e.id, s.id AS studentId, s.full_name AS studentName, s.level,
            e.started_on AS startedOn, e.status, u.full_name AS teacherName
       FROM enrollments e
       JOIN students s ON s.id = e.student_id
       LEFT JOIN teachers t ON t.id = e.teacher_id
       LEFT JOIN users u ON u.id = t.user_id
      WHERE e.course_id = ?
      ORDER BY CASE e.status WHEN 'active' THEN 0 WHEN 'paused' THEN 1 ELSE 2 END,
               s.full_name`,
    courseId,
  );
}

export type CourseTeacher = {
  id: string;
  name: string;
  instruments: string | null;
  sessions: number;
};

export function courseTeachers(courseId: string): CourseTeacher[] {
  return all<CourseTeacher>(
    `SELECT t.id, u.full_name AS name, t.instruments,
            (SELECT COUNT(*) FROM class_sessions cs
              WHERE cs.teacher_id = t.id AND cs.course_id = ?) AS sessions
       FROM teachers t
       JOIN users u ON u.id = t.user_id
      WHERE t.id IN (
        SELECT e.teacher_id FROM enrollments e
         WHERE e.course_id = ? AND e.teacher_id IS NOT NULL
        UNION
        SELECT cs.teacher_id FROM class_sessions cs WHERE cs.course_id = ?
      )
      ORDER BY u.full_name`,
    courseId,
    courseId,
    courseId,
  );
}

export function courseSessionCounts(courseId: string): {
  total: number;
  upcoming: number;
} {
  const row = one<{ total: number; upcoming: number }>(
    `SELECT COUNT(*) AS total,
            COALESCE(SUM(CASE WHEN starts_at >= ? AND status <> 'cancelled'
                              THEN 1 ELSE 0 END), 0) AS upcoming
       FROM class_sessions WHERE course_id = ?`,
    new Date().toISOString(),
    courseId,
  );
  return { total: row?.total ?? 0, upcoming: row?.upcoming ?? 0 };
}

export function courseLevelOptions(): string[] {
  return all<{ level: string }>(
    "SELECT DISTINCT level FROM courses WHERE level <> '' ORDER BY level",
  ).map((row) => row.level);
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

/** Stable URL segment for the public course list. */
function slugify(title: string): string {
  const base = title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return base || "course";
}

/** Rupees typed by an administrator, stored as integer paise. */
function parseFee(value: unknown): number | null {
  const raw = String(value ?? "").replace(/[,\s₹]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) return null;
  const rupees = Number(raw);
  if (!Number.isFinite(rupees) || rupees < 0 || rupees > 1_000_000) return null;
  return Math.round(rupees * 100);
}

export function saveCourse(input: {
  actorUserId: string;
  courseId?: string;
  form: FormData;
}): SaveResult {
  const { form } = input;
  const title = cleanText(form.get("title"), 160);
  if (title.length < 3) return { ok: false, error: "invalid_title" };

  const level = cleanText(form.get("level"), 60);
  if (level.length < 2) return { ok: false, error: "invalid_level" };

  const instrument = cleanText(form.get("instrument"), 60) || null;
  const description = cleanMultiline(form.get("description"), 2000);

  const duration = Number(form.get("duration_minutes") ?? 45);
  if (!Number.isInteger(duration) || duration < 15 || duration > 240) {
    return { ok: false, error: "invalid_duration" };
  }

  const feePaise = parseFee(form.get("fee_rupees"));
  if (feePaise === null) return { ok: false, error: "invalid_fee" };

  const sortOrder = Number(form.get("sort_order") ?? 0);
  if (!Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 9999) {
    return { ok: false, error: "invalid_order" };
  }

  const status = String(form.get("status") ?? "active");
  if (status !== "active" && status !== "inactive") {
    return { ok: false, error: "invalid_status" };
  }

  const duplicate = one<{ id: string }>(
    "SELECT id FROM courses WHERE lower(title) = lower(?) AND id <> ?",
    title,
    input.courseId ?? "",
  );
  if (duplicate) return { ok: false, error: "duplicate_course" };

  const existing = input.courseId
    ? one<{ id: string; slug: string }>(
        "SELECT id, slug FROM courses WHERE id = ?",
        input.courseId,
      )
    : undefined;
  if (input.courseId && !existing) return { ok: false, error: "not_found" };

  const id = existing?.id ?? randomUUID();

  try {
    transaction(() => {
      const now = new Date().toISOString();
      if (existing) {
        run(
          `UPDATE courses
              SET title = ?, level = ?, instrument = ?, description = ?,
                  duration_minutes = ?, fee_paise = ?, is_active = ?,
                  sort_order = ?
            WHERE id = ?`,
          title,
          level,
          instrument,
          description,
          duration,
          feePaise,
          status === "active" ? 1 : 0,
          sortOrder,
          id,
        );
      } else {
        let slug = slugify(title);
        if (one<{ id: string }>("SELECT id FROM courses WHERE slug = ?", slug)) {
          slug = `${slug}-${id.slice(0, 6)}`;
        }
        run(
          `INSERT INTO courses
             (id, slug, title, level, description, duration_minutes, fee_paise,
              instrument, is_active, sort_order)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          id,
          slug,
          title,
          level,
          description,
          duration,
          feePaise,
          instrument,
          status === "active" ? 1 : 0,
          sortOrder,
        );
      }

      recordAudit({
        actorUserId: input.actorUserId,
        action: existing ? "course.update" : "course.create",
        entity: "courses",
        entityId: id,
        detail: `${title} · ${level}${status === "inactive" ? " · inactive" : ""} (${now.slice(0, 10)})`,
      });
    });
  } catch (error) {
    console.error(
      "[admin] course save failed:",
      error instanceof Error ? error.name : "unknown error",
    );
    return { ok: false, error: "server" };
  }

  return { ok: true, id };
}

export function setCourseActive(input: {
  actorUserId: string;
  courseId: string;
  active: boolean;
}): SaveResult {
  const course = one<{ id: string; title: string; is_active: number }>(
    "SELECT id, title, is_active FROM courses WHERE id = ?",
    input.courseId,
  );
  if (!course) return { ok: false, error: "not_found" };
  if (course.is_active === (input.active ? 1 : 0)) {
    return { ok: true, id: course.id };
  }

  // Deactivating hides a course from new enrolments and dropdowns; existing
  // enrolments, classes and history are left untouched.
  run(
    "UPDATE courses SET is_active = ? WHERE id = ?",
    input.active ? 1 : 0,
    course.id,
  );
  recordAudit({
    actorUserId: input.actorUserId,
    action: input.active ? "course.activate" : "course.deactivate",
    entity: "courses",
    entityId: course.id,
    detail: course.title,
  });
  return { ok: true, id: course.id };
}
