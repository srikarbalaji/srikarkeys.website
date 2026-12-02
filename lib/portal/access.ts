import { one } from "@/lib/db";
import { listStudentsForUser, type AppUser } from "@/lib/auth";

/**
 * Library access rules for stored files.
 *
 * A file that backs a published resource is readable when the resource's
 * audience allows it: everyone, one student, or a course the student is
 * actively enrolled in. Used by the download route, so access is checked on
 * the server for every request — never by hiding a link.
 */

export function resourceVisibleToStudent(
  fileId: string,
  studentId: string,
): boolean {
  return Boolean(
    one<{ id: string }>(
      `SELECT r.id
         FROM resources r
        WHERE r.file_id = ? AND r.is_published = 1 AND r.archived_at IS NULL
          AND (
            r.audience = 'all'
            OR (r.audience = 'student' AND r.student_id = ?)
            OR (r.audience = 'course' AND r.course_id IN (
                  SELECT course_id FROM enrollments
                   WHERE student_id = ? AND status = 'active'))
          )
        LIMIT 1`,
      fileId,
      studentId,
      studentId,
    ),
  );
}

/** A library thumbnail follows exactly the visibility of its resource. */
export function thumbnailVisibleToStudent(
  fileId: string,
  studentId: string,
): boolean {
  return Boolean(
    one<{ id: string }>(
      `SELECT r.id
         FROM resources r
        WHERE r.thumbnail_file_id = ? AND r.is_published = 1 AND r.archived_at IS NULL
          AND (
            r.audience = 'all'
            OR (r.audience = 'student' AND r.student_id = ?)
            OR (r.audience = 'course' AND r.course_id IN (
                  SELECT course_id FROM enrollments
                   WHERE student_id = ? AND status = 'active'))
          )
        LIMIT 1`,
      fileId,
      studentId,
      studentId,
    ),
  );
}

export function thumbnailVisibleToUser(user: AppUser, fileId: string): boolean {
  if (user.role !== "student" && user.role !== "parent") return false;
  return listStudentsForUser(user).some((student) =>
    thumbnailVisibleToStudent(fileId, student.id),
  );
}

/** True when a file is reachable through any student the user may access. */
export function resourceVisibleToUser(user: AppUser, fileId: string): boolean {
  if (user.role !== "student" && user.role !== "parent") return false;
  return listStudentsForUser(user).some((student) =>
    resourceVisibleToStudent(fileId, student.id),
  );
}

/** Homework attachments exist only for homework assigned to the student. */
export function homeworkFileVisibleToStudent(
  fileId: string,
  studentId: string,
): boolean {
  return Boolean(
    one<{ id: string }>(
      // homework_files has a composite key, so return its homework id.
      `SELECT hf.homework_id AS id
         FROM homework_files hf
         JOIN homework_assignments ha ON ha.homework_id = hf.homework_id
         JOIN homework h ON h.id = hf.homework_id
        WHERE hf.file_id = ? AND ha.student_id = ? AND h.status = 'published'
        LIMIT 1`,
      fileId,
      studentId,
    ),
  );
}

export function homeworkFileVisibleToUser(
  user: AppUser,
  fileId: string,
): boolean {
  if (user.role !== "student" && user.role !== "parent") return false;
  return listStudentsForUser(user).some((student) =>
    homeworkFileVisibleToStudent(fileId, student.id),
  );
}
