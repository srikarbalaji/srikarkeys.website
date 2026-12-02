import { one, all } from "@/lib/db";
import {
  effectiveStatusOf,
  listInvitationsForUser,
  type InvitationEffectiveStatus,
  type InvitationRecord,
} from "@/lib/invitations/store";

/**
 * Read queries for Admin account management.
 *
 * These functions never decide access: every caller has already passed
 * requireAdminPortal / requireAdminMutation.
 */

export type AdminStudentRow = {
  id: string;
  fullName: string;
  programme: string;
  level: string;
  status: string;
  joinedOn: string;
  email: string;
  deactivatedAt: string | null;
  teachers: string | null;
  invitationStatus: InvitationEffectiveStatus | null;
  invitationExpiresAt: string | null;
};

export function listAdminStudents(): AdminStudentRow[] {
  const rows = all<
    Omit<AdminStudentRow, "invitationStatus"> & {
      invStatus: InvitationRecord["status"] | null;
      invExpiresAt: string | null;
    }
  >(
    `SELECT s.id, s.full_name AS fullName, s.programme, s.level, s.status,
            s.joined_on AS joinedOn, u.email,
            u.deactivated_at AS deactivatedAt,
            (SELECT group_concat(u2.full_name, ', ')
               FROM teacher_students ts
               JOIN teachers t ON t.id = ts.teacher_id
               JOIN users u2 ON u2.id = t.user_id
              WHERE ts.student_id = s.id) AS teachers,
            (SELECT i.status FROM invitations i
              WHERE i.user_id = s.login_user_id AND i.kind = 'student'
              ORDER BY i.created_at DESC LIMIT 1) AS invStatus,
            (SELECT i.expires_at FROM invitations i
              WHERE i.user_id = s.login_user_id AND i.kind = 'student'
              ORDER BY i.created_at DESC LIMIT 1) AS invExpiresAt
       FROM students s
       JOIN users u ON u.id = s.login_user_id
      ORDER BY s.full_name`,
  );

  return rows.map((row) => ({
    id: row.id,
    fullName: row.fullName,
    programme: row.programme,
    level: row.level,
    status: row.status,
    joinedOn: row.joinedOn,
    email: row.email,
    deactivatedAt: row.deactivatedAt,
    teachers: row.teachers,
    invitationStatus: row.invStatus
      ? effectiveStatusOf(row.invStatus, row.invExpiresAt ?? "")
      : null,
    invitationExpiresAt: row.invExpiresAt,
  }));
}

export type AdminStudentDetail = {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  phone: string | null;
  dateOfBirth: string | null;
  programme: string;
  level: string;
  guardianName: string | null;
  contactEmail: string | null;
  status: string;
  joinedOn: string;
  deactivatedAt: string | null;
  lastLoginAt: string | null;
  teachers: { id: string; name: string; isPrimary: number }[];
  courses: { id: string; title: string }[];
  parents: { userId: string; name: string; email: string; relationship: string }[];
  invitations: InvitationRecord[];
};

export function getAdminStudent(studentId: string): AdminStudentDetail | undefined {
  const row = one<{
    id: string;
    login_user_id: string;
    full_name: string;
    email: string;
    phone: string | null;
    date_of_birth: string | null;
    programme: string;
    level: string;
    guardian_name: string | null;
    contact_email: string | null;
    status: string;
    joined_on: string;
    deactivated_at: string | null;
    last_login_at: string | null;
  }>(
    `SELECT s.id, s.login_user_id, s.full_name, s.date_of_birth, s.programme,
            s.level, s.guardian_name, s.contact_email, s.status, s.joined_on,
            u.email, u.phone, u.deactivated_at, u.last_login_at
       FROM students s
       JOIN users u ON u.id = s.login_user_id
      WHERE s.id = ?`,
    studentId,
  );
  if (!row) return undefined;

  const teachers = all<{ id: string; name: string; isPrimary: number }>(
    `SELECT t.id, u.full_name AS name, ts.is_primary AS isPrimary
       FROM teacher_students ts
       JOIN teachers t ON t.id = ts.teacher_id
       JOIN users u ON u.id = t.user_id
      WHERE ts.student_id = ?
      ORDER BY ts.is_primary DESC, u.full_name`,
    studentId,
  );

  const courses = all<{ id: string; title: string }>(
    `SELECT c.id, c.title
       FROM enrollments e
       JOIN courses c ON c.id = e.course_id
      WHERE e.student_id = ? AND e.status = 'active'
      ORDER BY c.title`,
    studentId,
  );

  const parents = all<{
    userId: string;
    name: string;
    email: string;
    relationship: string;
  }>(
    `SELECT u.id AS userId, u.full_name AS name, u.email, sp.relationship
       FROM student_parents sp
       JOIN users u ON u.id = sp.user_id
      WHERE sp.student_id = ?
      ORDER BY u.full_name`,
    studentId,
  );

  return {
    id: row.id,
    userId: row.login_user_id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    dateOfBirth: row.date_of_birth,
    programme: row.programme,
    level: row.level,
    guardianName: row.guardian_name,
    contactEmail: row.contact_email,
    status: row.status,
    joinedOn: row.joined_on,
    deactivatedAt: row.deactivated_at,
    lastLoginAt: row.last_login_at,
    teachers,
    courses,
    parents,
    invitations: listInvitationsForUser(row.login_user_id),
  };
}

export type AdminTeacherRow = {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  title: string | null;
  instruments: string | null;
  deactivatedAt: string | null;
  studentCount: number;
  invitationStatus: InvitationEffectiveStatus | null;
};

export function listAdminTeachers(): AdminTeacherRow[] {
  const rows = all<
    Omit<AdminTeacherRow, "invitationStatus"> & {
      invStatus: InvitationRecord["status"] | null;
      invExpiresAt: string | null;
    }
  >(
    `SELECT t.id, t.user_id AS userId, u.full_name AS fullName, u.email,
            t.title, t.instruments, u.deactivated_at AS deactivatedAt,
            (SELECT COUNT(*) FROM teacher_students ts WHERE ts.teacher_id = t.id) AS studentCount,
            (SELECT i.status FROM invitations i
              WHERE i.user_id = t.user_id AND i.kind = 'teacher'
              ORDER BY i.created_at DESC LIMIT 1) AS invStatus,
            (SELECT i.expires_at FROM invitations i
              WHERE i.user_id = t.user_id AND i.kind = 'teacher'
              ORDER BY i.created_at DESC LIMIT 1) AS invExpiresAt
       FROM teachers t
       JOIN users u ON u.id = t.user_id
      ORDER BY u.full_name`,
  );

  return rows.map((row) => ({
    id: row.id,
    userId: row.userId,
    fullName: row.fullName,
    email: row.email,
    title: row.title,
    instruments: row.instruments,
    deactivatedAt: row.deactivatedAt,
    studentCount: row.studentCount,
    invitationStatus: row.invStatus
      ? effectiveStatusOf(row.invStatus, row.invExpiresAt ?? "")
      : null,
  }));
}

export type AdminTeacherDetail = {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  title: string | null;
  instruments: string | null;
  bio: string | null;
  qualifications: string | null;
  deactivatedAt: string | null;
  lastLoginAt: string | null;
  students: { id: string; fullName: string; programme: string; isPrimary: number }[];
  invitations: InvitationRecord[];
};

export function getAdminTeacher(teacherId: string): AdminTeacherDetail | undefined {
  const row = one<{
    id: string;
    user_id: string;
    full_name: string;
    email: string;
    title: string | null;
    instruments: string | null;
    bio: string | null;
    qualifications: string | null;
    deactivated_at: string | null;
    last_login_at: string | null;
  }>(
    `SELECT t.id, t.user_id, t.title, t.instruments, t.bio, t.qualifications,
            u.full_name, u.email, u.deactivated_at, u.last_login_at
       FROM teachers t
       JOIN users u ON u.id = t.user_id
      WHERE t.id = ?`,
    teacherId,
  );
  if (!row) return undefined;

  const students = all<{
    id: string;
    fullName: string;
    programme: string;
    isPrimary: number;
  }>(
    `SELECT s.id, s.full_name AS fullName, s.programme, ts.is_primary AS isPrimary
       FROM teacher_students ts
       JOIN students s ON s.id = ts.student_id
      WHERE ts.teacher_id = ?
      ORDER BY s.full_name`,
    teacherId,
  );

  return {
    id: row.id,
    userId: row.user_id,
    fullName: row.full_name,
    email: row.email,
    title: row.title,
    instruments: row.instruments,
    bio: row.bio,
    qualifications: row.qualifications,
    deactivatedAt: row.deactivated_at,
    lastLoginAt: row.last_login_at,
    students,
    invitations: listInvitationsForUser(row.user_id),
  };
}

export function listCourses(): { id: string; title: string; level: string }[] {
  return all<{ id: string; title: string; level: string }>(
    "SELECT id, title, level FROM courses WHERE is_active = 1 ORDER BY sort_order, title",
  );
}

export function listTeacherOptions(): { id: string; name: string }[] {
  return all<{ id: string; name: string }>(
    `SELECT t.id, u.full_name AS name
       FROM teachers t
       JOIN users u ON u.id = t.user_id
      WHERE u.deactivated_at IS NULL
      ORDER BY u.full_name`,
  );
}

export function listStudentOptions(): {
  id: string;
  fullName: string;
  programme: string;
}[] {
  return all<{ id: string; fullName: string; programme: string }>(
    "SELECT id, full_name AS fullName, programme FROM students ORDER BY full_name",
  );
}

export function listParentOptions(): {
  userId: string;
  name: string;
  email: string;
}[] {
  return all<{ userId: string; name: string; email: string }>(
    `SELECT id AS userId, full_name AS name, email
       FROM users WHERE role = 'parent' ORDER BY full_name`,
  );
}

/** Counters for the admin dashboard and the invitations page. */
export function invitationCounts(): {
  pending: number;
  accepted: number;
  expired: number;
  revoked: number;
} {
  const rows = all<{ status: string; expires_at: string }>(
    "SELECT status, expires_at FROM invitations",
  );
  let pending = 0;
  let accepted = 0;
  let expired = 0;
  let revoked = 0;
  const now = Date.now();
  for (const row of rows) {
    if (row.status === "accepted") accepted += 1;
    else if (row.status === "revoked" || row.status === "superseded") revoked += 1;
    else if (new Date(row.expires_at).getTime() <= now) expired += 1;
    else pending += 1;
  }
  return { pending, accepted, expired, revoked };
}
