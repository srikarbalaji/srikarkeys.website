import { all, one } from "@/lib/db";

/**
 * Library items a teacher may open.
 *
 * A teacher sees an item when it is published and not archived and at least
 * one of these is true:
 *   - it is shared with every student;
 *   - they uploaded / own it;
 *   - it belongs to a course their assigned students are enrolled in;
 *   - its instrument matches one the teacher teaches.
 *
 * Nothing here relies on the client: the ids are resolved from the session
 * teacher record on the server.
 */

export type TeacherLibraryItem = {
  id: string;
  title: string;
  description: string | null;
  kind: string;
  materialType: string | null;
  category: string | null;
  level: string | null;
  instrument: string | null;
  audience: string;
  url: string | null;
  fileId: string | null;
  videoProvider: string | null;
  thumbnailFileId: string | null;
  courseTitle: string | null;
  createdAt: string;
};

export function teacherInstruments(teacherId: string): string[] {
  const row = one<{ instruments: string | null }>(
    "SELECT instruments FROM teachers WHERE id = ?",
    teacherId,
  );
  return (row?.instruments ?? "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

export function teacherLibraryItems(
  teacherId: string,
  kind: "video" | "pdf" | "link",
  options: { q?: string; category?: string } = {},
): TeacherLibraryItem[] {
  const instruments = teacherInstruments(teacherId);
  const params: (string | number)[] = [kind, teacherId, teacherId];
  let instrumentClause = "";
  if (instruments.length > 0) {
    instrumentClause = ` OR (r.instrument IS NOT NULL AND r.instrument IN (${instruments
      .map(() => "?")
      .join(", ")}))`;
    params.push(...instruments);
  }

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
  params.push(120);

  return all<TeacherLibraryItem>(
    `SELECT r.id, r.title, r.description, r.kind, r.material_type AS materialType,
            r.category, r.level, r.instrument, r.audience, r.url,
            r.file_id AS fileId, r.video_provider AS videoProvider,
            r.thumbnail_file_id AS thumbnailFileId, c.title AS courseTitle,
            r.created_at AS createdAt
       FROM resources r
       LEFT JOIN courses c ON c.id = r.course_id
      WHERE r.kind = ? AND r.is_published = 1 AND r.archived_at IS NULL
        AND (
          r.audience = 'all'
          OR r.teacher_id = ?
          OR r.course_id IN (
               SELECT course_id FROM enrollments WHERE teacher_id = ?
             )${instrumentClause}
        )${filter}
      ORDER BY r.sort_order, r.created_at DESC
      LIMIT ?`,
    ...params,
  );
}

/**
 * True when a stored file backs a library item this teacher may use:
 * either the resource's own file or its thumbnail.
 */
export function teacherCanAccessLibraryFile(
  teacherId: string,
  fileId: string,
): boolean {
  const instruments = teacherInstruments(teacherId);
  const params: (string | number)[] = [fileId, fileId, teacherId, teacherId];
  let instrumentClause = "";
  if (instruments.length > 0) {
    instrumentClause = ` OR (r.instrument IS NOT NULL AND r.instrument IN (${instruments
      .map(() => "?")
      .join(", ")}))`;
    params.push(...instruments);
  }

  return Boolean(
    one<{ id: string }>(
      `SELECT r.id
         FROM resources r
        WHERE (r.file_id = ? OR r.thumbnail_file_id = ?)
          AND r.is_published = 1 AND r.archived_at IS NULL
          AND (
            r.audience = 'all'
            OR r.teacher_id = ?
            OR r.course_id IN (
                 SELECT course_id FROM enrollments WHERE teacher_id = ?
               )${instrumentClause}
          )
        LIMIT 1`,
      ...params,
    ),
  );
}

export function teacherLibraryItem(
  teacherId: string,
  resourceId: string,
): TeacherLibraryItem | undefined {
  return teacherLibraryItems(teacherId, "video").concat(
    teacherLibraryItems(teacherId, "pdf"),
    teacherLibraryItems(teacherId, "link"),
  ).find((item) => item.id === resourceId);
}
