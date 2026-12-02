import { randomUUID } from "node:crypto";
import { hashPassword } from "@/lib/auth";
import { one, run, transaction } from "@/lib/db";
import { isEmail } from "@/lib/enquiry/validation";
import { recordAudit } from "@/lib/portal/audit";
import { sendInvitationEmail } from "@/lib/invitations/email";
import { invitationLink } from "@/lib/invitations/link";
import {
  createInvitation,
  findInvitationById,
  markInvitationDelivery,
  recordInvitationEvent,
  revokePendingInvitationsForUser,
  supersedePendingInvitations,
  type InvitationKind,
} from "@/lib/invitations/store";

/**
 * Account provisioning.
 *
 * Only an authenticated admin can reach these functions (the route handlers
 * call requireAdminMutation first). A new account is created deactivated, with
 * a random unusable password hash, and can only be activated by consuming a
 * single-use invitation. No password is ever generated, stored in plain text or
 * emailed.
 */

export type InviteMode = "link" | "email";

export type AdminErrorCode =
  | "invalid_name"
  | "invalid_email"
  | "invalid_date"
  | "invalid_parent_email"
  | "parent_same_email"
  | "parent_role"
  | "email_taken"
  | "not_found"
  | "course_missing"
  | "teacher_missing"
  | "not_reissuable"
  | "already_linked"
  | "invalid_student";

export class AdminActionError extends Error {
  constructor(
    readonly code: AdminErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "AdminActionError";
  }
}

export type IssuedInvitation = {
  id: string;
  kind: InvitationKind;
  email: string;
  recipientName: string;
  url: string;
  expiresAt: string;
  delivery: "link" | "sent" | "not_configured" | "failed";
  deliveryDetail?: string;
};

type PendingInvitation = {
  id: string;
  token: string;
  kind: InvitationKind;
  email: string;
  recipientName: string;
  expiresAt: string;
};

/* ------------------------------------------------------------------ */
/* Validation helpers                                                  */
/* ------------------------------------------------------------------ */

function cleanText(value: unknown, max = 160): string {
  return String(value ?? "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

function cleanMultiline(value: unknown, max = 1200): string | null {
  const text = String(value ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, " ")
    .trim()
    .slice(0, max);
  return text.length > 0 ? text : null;
}

function normaliseEmail(value: unknown): string | null {
  const email = String(value ?? "").trim().toLowerCase();
  return isEmail(email) ? email : null;
}

function validDate(value: unknown): string | null {
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
  const parsed = new Date(`${raw}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  if (parsed.toISOString().slice(0, 10) !== raw) return null;
  return raw;
}

/** A hash that can never match user input, so an invited account cannot sign in. */
function unusablePasswordHash(): string {
  return hashPassword(`invite-pending:${randomUUID()}:${randomUUID()}`);
}

function insertUser(input: {
  email: string;
  fullName: string;
  role: "student" | "teacher" | "parent";
  deactivated: boolean;
}): string {
  const id = randomUUID();
  const now = new Date().toISOString();
  run(
    `INSERT INTO users
       (id, email, password_hash, full_name, role, created_at, updated_at,
        must_change_password, deactivated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`,
    id,
    input.email,
    unusablePasswordHash(),
    input.fullName,
    input.role,
    now,
    now,
    input.deactivated ? now : null,
  );
  return id;
}

/* ------------------------------------------------------------------ */
/* Delivery                                                            */
/* ------------------------------------------------------------------ */

async function dispatchInvitations(
  pending: PendingInvitation[],
  mode: InviteMode,
): Promise<IssuedInvitation[]> {
  const issued: IssuedInvitation[] = [];

  for (const item of pending) {
    const url = invitationLink(item.token);

    if (mode === "email") {
      const outcome = await sendInvitationEmail({
        to: item.email,
        name: item.recipientName,
        kind: item.kind,
        url,
        expiresAt: item.expiresAt,
      });

      if (outcome.status === "sent") {
        markInvitationDelivery(item.id, "sent");
      } else if (outcome.status === "not_configured") {
        markInvitationDelivery(item.id, "not_configured", outcome.reason);
      } else {
        markInvitationDelivery(item.id, "failed", outcome.error);
      }

      issued.push({
        id: item.id,
        kind: item.kind,
        email: item.email,
        recipientName: item.recipientName,
        url,
        expiresAt: item.expiresAt,
        delivery: outcome.status,
        deliveryDetail:
          outcome.status === "not_configured"
            ? outcome.reason
            : outcome.status === "failed"
              ? outcome.error
              : undefined,
      });
      continue;
    }

    // Link mode: no email is involved, so the link is always available.
    recordInvitationEvent({
      invitationId: item.id,
      event: "link_copied",
      detail: "Link issued for manual sharing",
    });
    issued.push({
      id: item.id,
      kind: item.kind,
      email: item.email,
      recipientName: item.recipientName,
      url,
      expiresAt: item.expiresAt,
      delivery: "link",
    });
  }

  return issued;
}

/* ------------------------------------------------------------------ */
/* Student accounts                                                    */
/* ------------------------------------------------------------------ */

export async function createStudentAccount(input: {
  actorUserId: string;
  fullName: string;
  email: string;
  dateOfBirth?: string | null;
  guardianName?: string | null;
  level?: string | null;
  courseId?: string | null;
  teacherId?: string | null;
  parentEmail?: string | null;
  mode: InviteMode;
}): Promise<{ studentId: string; invitations: IssuedInvitation[] }> {
  const fullName = cleanText(input.fullName, 120);
  if (fullName.length < 2) {
    throw new AdminActionError("invalid_name", "Enter the student's full name.");
  }

  const email = normaliseEmail(input.email);
  if (!email) {
    throw new AdminActionError("invalid_email", "Enter a valid email address.");
  }

  const dateOfBirth = validDate(input.dateOfBirth);
  if (input.dateOfBirth && !dateOfBirth) {
    throw new AdminActionError("invalid_date", "Enter the date of birth as YYYY-MM-DD.");
  }

  const guardianName = cleanText(input.guardianName, 120) || null;
  const level = cleanText(input.level, 40) || "Beginner";

  const course = input.courseId
    ? one<{ id: string; title: string; level: string }>(
        "SELECT id, title, level FROM courses WHERE id = ?",
        input.courseId,
      )
    : undefined;
  if (input.courseId && !course) {
    throw new AdminActionError("course_missing", "That course no longer exists.");
  }

  const teacher = input.teacherId
    ? one<{ id: string }>("SELECT id FROM teachers WHERE id = ?", input.teacherId)
    : undefined;
  if (input.teacherId && !teacher) {
    throw new AdminActionError("teacher_missing", "That teacher no longer exists.");
  }

  const parentEmail = input.parentEmail ? normaliseEmail(input.parentEmail) : null;
  if (input.parentEmail && !parentEmail) {
    throw new AdminActionError("invalid_parent_email", "Enter a valid parent email address.");
  }
  if (parentEmail && parentEmail === email) {
    throw new AdminActionError(
      "parent_same_email",
      "The parent email must be different from the student's login email.",
    );
  }

  const programme = course?.title ?? "Piano";
  const pending: PendingInvitation[] = [];

  const studentId = transaction(() => {
    const existing = one<{ id: string }>(
      "SELECT id FROM users WHERE lower(email) = lower(?)",
      email,
    );
    if (existing) {
      throw new AdminActionError(
        "email_taken",
        "An account with that email already exists.",
      );
    }

    const userId = insertUser({ email, fullName, role: "student", deactivated: true });
    const newStudentId = randomUUID();
    const now = new Date().toISOString();

    run(
      `INSERT INTO students
         (id, login_user_id, full_name, date_of_birth, programme, level, joined_on,
          guardian_name, status, contact_email, timezone, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, 'Asia/Kolkata', ?)`,
      newStudentId,
      userId,
      fullName,
      dateOfBirth,
      programme,
      level,
      now.slice(0, 10),
      guardianName,
      email,
      now,
    );

    if (course) {
      run(
        `INSERT INTO enrollments
           (id, student_id, course_id, started_on, status, teacher_id)
         VALUES (?, ?, ?, ?, 'active', ?)`,
        randomUUID(),
        newStudentId,
        course.id,
        now.slice(0, 10),
        teacher?.id ?? null,
      );
    }

    if (teacher) {
      run(
        `INSERT INTO teacher_students (teacher_id, student_id, assigned_on, is_primary)
         VALUES (?, ?, ?, 1)`,
        teacher.id,
        newStudentId,
        now.slice(0, 10),
      );
    }

    if (parentEmail) {
      const parent = one<{ id: string; role: string; full_name: string }>(
        "SELECT id, role, full_name FROM users WHERE lower(email) = lower(?)",
        parentEmail,
      );

      if (parent) {
        if (parent.role !== "parent") {
          throw new AdminActionError(
            "parent_role",
            "That email belongs to a non-parent account. Use a different parent email.",
          );
        }
        run(
          `INSERT INTO student_parents (student_id, user_id, relationship)
           VALUES (?, ?, 'Guardian')
           ON CONFLICT(student_id, user_id) DO NOTHING`,
          newStudentId,
          parent.id,
        );
      } else {
        const parentName = guardianName ?? "Parent / Guardian";
        const parentUserId = insertUser({
          email: parentEmail,
          fullName: parentName,
          role: "parent",
          deactivated: true,
        });
        run(
          `INSERT INTO student_parents (student_id, user_id, relationship)
           VALUES (?, ?, 'Guardian')`,
          newStudentId,
          parentUserId,
        );
        const parentInvite = createInvitation({
          userId: parentUserId,
          kind: "parent",
          email: parentEmail,
          studentId: newStudentId,
          createdByUserId: input.actorUserId,
          note: `Parent account for ${fullName}`,
        });
        pending.push({
          id: parentInvite.invitation.id,
          token: parentInvite.token,
          kind: "parent",
          email: parentEmail,
          recipientName: parentName,
          expiresAt: parentInvite.invitation.expiresAt,
        });
      }
    }

    const invitation = createInvitation({
      userId,
      kind: "student",
      email,
      studentId: newStudentId,
      createdByUserId: input.actorUserId,
      note: programme,
    });
    pending.push({
      id: invitation.invitation.id,
      token: invitation.token,
      kind: "student",
      email,
      recipientName: fullName,
      expiresAt: invitation.invitation.expiresAt,
    });

    recordAudit({
      actorUserId: input.actorUserId,
      action: "student.create",
      entity: "students",
      entityId: newStudentId,
      detail: `account + invitation (${programme})`,
    });

    return newStudentId;
  });

  const invitations = await dispatchInvitations(pending, input.mode);
  return { studentId, invitations };
}

/* ------------------------------------------------------------------ */
/* Teacher accounts                                                    */
/* ------------------------------------------------------------------ */

export async function createTeacherAccount(input: {
  actorUserId: string;
  fullName: string;
  email: string;
  title?: string | null;
  instruments?: string | null;
  qualifications?: string | null;
  mode: InviteMode;
}): Promise<{ teacherId: string; invitations: IssuedInvitation[] }> {
  const fullName = cleanText(input.fullName, 120);
  if (fullName.length < 2) {
    throw new AdminActionError("invalid_name", "Enter the teacher's full name.");
  }
  const email = normaliseEmail(input.email);
  if (!email) {
    throw new AdminActionError("invalid_email", "Enter a valid email address.");
  }

  const title = cleanText(input.title, 80) || null;
  const instruments = cleanText(input.instruments, 120) || null;
  const qualifications = cleanText(input.qualifications, 160) || null;
  const pending: PendingInvitation[] = [];

  const teacherId = transaction(() => {
    const existing = one<{ id: string }>(
      "SELECT id FROM users WHERE lower(email) = lower(?)",
      email,
    );
    if (existing) {
      throw new AdminActionError(
        "email_taken",
        "An account with that email already exists.",
      );
    }

    const userId = insertUser({ email, fullName, role: "teacher", deactivated: true });
    const newTeacherId = randomUUID();
    const now = new Date().toISOString();

    run(
      `INSERT INTO teachers (id, user_id, title, instruments, qualifications, timezone, updated_at)
       VALUES (?, ?, ?, ?, ?, 'Asia/Kolkata', ?)`,
      newTeacherId,
      userId,
      title,
      instruments,
      qualifications,
      now,
    );

    const invitation = createInvitation({
      userId,
      kind: "teacher",
      email,
      createdByUserId: input.actorUserId,
      note: title,
    });
    pending.push({
      id: invitation.invitation.id,
      token: invitation.token,
      kind: "teacher",
      email,
      recipientName: fullName,
      expiresAt: invitation.invitation.expiresAt,
    });

    recordAudit({
      actorUserId: input.actorUserId,
      action: "teacher.create",
      entity: "teachers",
      entityId: newTeacherId,
      detail: "account + invitation",
    });

    return newTeacherId;
  });

  const invitations = await dispatchInvitations(pending, input.mode);
  return { teacherId, invitations };
}

/* ------------------------------------------------------------------ */
/* Edits and assignments                                               */
/* ------------------------------------------------------------------ */

export function updateStudentRecord(input: {
  actorUserId: string;
  studentId: string;
  fullName: string;
  dateOfBirth?: string | null;
  level: string;
  guardianName?: string | null;
  contactEmail?: string | null;
  courseId?: string | null;
  teacherIds: string[];
}): void {
  const fullName = cleanText(input.fullName, 120);
  if (fullName.length < 2) {
    throw new AdminActionError("invalid_name", "Enter the student's full name.");
  }
  const dateOfBirth = validDate(input.dateOfBirth);
  if (input.dateOfBirth && !dateOfBirth) {
    throw new AdminActionError("invalid_date", "Enter the date of birth as YYYY-MM-DD.");
  }
  const contactEmail = input.contactEmail ? normaliseEmail(input.contactEmail) : null;
  if (input.contactEmail && !contactEmail) {
    throw new AdminActionError("invalid_email", "Enter a valid contact email address.");
  }
  const level = cleanText(input.level, 40) || "Beginner";
  const guardianName = cleanText(input.guardianName, 120) || null;

  const course = input.courseId
    ? one<{ id: string; title: string }>(
        "SELECT id, title FROM courses WHERE id = ?",
        input.courseId,
      )
    : undefined;
  if (input.courseId && !course) {
    throw new AdminActionError("course_missing", "That course no longer exists.");
  }

  const teacherIds = Array.from(new Set(input.teacherIds.filter(Boolean)));
  const teachers = teacherIds.map((id) => {
    const teacher = one<{ id: string }>("SELECT id FROM teachers WHERE id = ?", id);
    if (!teacher) {
      throw new AdminActionError("teacher_missing", "A selected teacher no longer exists.");
    }
    return teacher.id;
  });

  transaction(() => {
    const student = one<{ id: string; login_user_id: string }>(
      "SELECT id, login_user_id FROM students WHERE id = ?",
      input.studentId,
    );
    if (!student) {
      throw new AdminActionError("not_found", "That student record no longer exists.");
    }

    const now = new Date().toISOString();
    run(
      `UPDATE students
          SET full_name = ?, date_of_birth = ?, level = ?, guardian_name = ?,
              contact_email = ?, updated_at = ?
        WHERE id = ?`,
      fullName,
      dateOfBirth,
      level,
      guardianName,
      contactEmail,
      now,
      input.studentId,
    );
    run(
      "UPDATE users SET full_name = ?, updated_at = ? WHERE id = ?",
      fullName,
      now,
      student.login_user_id,
    );

    if (course) {
      const enrolled = one<{ id: string }>(
        `SELECT id FROM enrollments
          WHERE student_id = ? AND course_id = ? AND status = 'active'`,
        input.studentId,
        course.id,
      );
      if (!enrolled) {
        run(
          `INSERT INTO enrollments (id, student_id, course_id, started_on, status)
           VALUES (?, ?, ?, ?, 'active')`,
          randomUUID(),
          input.studentId,
          course.id,
          now.slice(0, 10),
        );
      }
      run(
        "UPDATE students SET programme = ?, updated_at = ? WHERE id = ?",
        course.title,
        now,
        input.studentId,
      );
    }

    run("DELETE FROM teacher_students WHERE student_id = ?", input.studentId);
    teachers.forEach((teacherId, index) => {
      run(
        `INSERT INTO teacher_students (teacher_id, student_id, assigned_on, is_primary)
         VALUES (?, ?, ?, ?)`,
        teacherId,
        input.studentId,
        now.slice(0, 10),
        index === 0 ? 1 : 0,
      );
    });

    recordAudit({
      actorUserId: input.actorUserId,
      action: "student.update",
      entity: "students",
      entityId: input.studentId,
      detail: `details, course and ${teachers.length} teacher assignment(s)`,
    });
  });
}

export function updateTeacherRecord(input: {
  actorUserId: string;
  teacherId: string;
  fullName: string;
  title?: string | null;
  instruments?: string | null;
  bio?: string | null;
  qualifications?: string | null;
}): void {
  const fullName = cleanText(input.fullName, 120);
  if (fullName.length < 2) {
    throw new AdminActionError("invalid_name", "Enter the teacher's full name.");
  }

  transaction(() => {
    const teacher = one<{ id: string; user_id: string }>(
      "SELECT id, user_id FROM teachers WHERE id = ?",
      input.teacherId,
    );
    if (!teacher) {
      throw new AdminActionError("not_found", "That teacher record no longer exists.");
    }
    const now = new Date().toISOString();
    run(
      `UPDATE teachers
          SET title = ?, instruments = ?, bio = ?, qualifications = ?, updated_at = ?
        WHERE id = ?`,
      cleanText(input.title, 80) || null,
      cleanText(input.instruments, 120) || null,
      cleanMultiline(input.bio),
      cleanText(input.qualifications, 160) || null,
      now,
      input.teacherId,
    );
    run(
      "UPDATE users SET full_name = ?, updated_at = ? WHERE id = ?",
      fullName,
      now,
      teacher.user_id,
    );
    recordAudit({
      actorUserId: input.actorUserId,
      action: "teacher.update",
      entity: "teachers",
      entityId: input.teacherId,
      detail: "profile details",
    });
  });
}

export function setTeacherStudents(input: {
  actorUserId: string;
  teacherId: string;
  studentIds: string[];
}): void {
  transaction(() => {
    const teacher = one<{ id: string }>(
      "SELECT id FROM teachers WHERE id = ?",
      input.teacherId,
    );
    if (!teacher) {
      throw new AdminActionError("not_found", "That teacher record no longer exists.");
    }

    const unique = Array.from(new Set(input.studentIds.filter(Boolean)));
    for (const studentId of unique) {
      const student = one<{ id: string }>(
        "SELECT id FROM students WHERE id = ?",
        studentId,
      );
      if (!student) {
        throw new AdminActionError("invalid_student", "A selected student no longer exists.");
      }
    }

    const now = new Date().toISOString();
    const primary = one<{ student_id: string }>(
      "SELECT student_id FROM teacher_students WHERE teacher_id = ? AND is_primary = 1 LIMIT 1",
      input.teacherId,
    );

    run("DELETE FROM teacher_students WHERE teacher_id = ?", input.teacherId);
    for (const studentId of unique) {
      run(
        `INSERT INTO teacher_students (teacher_id, student_id, assigned_on, is_primary)
         VALUES (?, ?, ?, ?)`,
        input.teacherId,
        studentId,
        now.slice(0, 10),
        primary?.student_id === studentId ? 1 : 0,
      );
    }

    recordAudit({
      actorUserId: input.actorUserId,
      action: "teacher.assign",
      entity: "teachers",
      entityId: input.teacherId,
      detail: `${unique.length} student(s) assigned`,
    });
  });
}

/* ------------------------------------------------------------------ */
/* Parent links                                                        */
/* ------------------------------------------------------------------ */

export async function linkParentToStudent(input: {
  actorUserId: string;
  studentId: string;
  parentEmail: string;
  guardianName?: string | null;
  mode: InviteMode;
}): Promise<{ linked: boolean; invitations: IssuedInvitation[] }> {
  const email = normaliseEmail(input.parentEmail);
  if (!email) {
    throw new AdminActionError("invalid_parent_email", "Enter a valid parent email address.");
  }

  const pending: PendingInvitation[] = [];

  const linked = transaction(() => {
    const student = one<{ id: string; full_name: string; login_user_id: string }>(
      "SELECT id, full_name, login_user_id FROM students WHERE id = ?",
      input.studentId,
    );
    if (!student) {
      throw new AdminActionError("not_found", "That student record no longer exists.");
    }

    const parent = one<{ id: string; role: string; full_name: string }>(
      "SELECT id, role, full_name FROM users WHERE lower(email) = lower(?)",
      email,
    );

    if (parent) {
      if (parent.role !== "parent") {
        throw new AdminActionError(
          "parent_role",
          "That email belongs to a non-parent account.",
        );
      }
      const alreadyListed = one<{ student_id: string }>(
        "SELECT student_id FROM student_parents WHERE student_id = ? AND user_id = ?",
        input.studentId,
        parent.id,
      );
      if (alreadyListed) return true;

      run(
        `INSERT INTO student_parents (student_id, user_id, relationship)
         VALUES (?, ?, 'Guardian')`,
        input.studentId,
        parent.id,
      );
      recordAudit({
        actorUserId: input.actorUserId,
        action: "parent.link",
        entity: "student_parents",
        entityId: input.studentId,
        detail: "existing parent account linked",
      });
      return true;
    }

    const parentName = cleanText(input.guardianName, 120) || "Parent / Guardian";
    const parentUserId = insertUser({
      email,
      fullName: parentName,
      role: "parent",
      deactivated: true,
    });
    run(
      `INSERT INTO student_parents (student_id, user_id, relationship)
       VALUES (?, ?, 'Guardian')`,
      input.studentId,
      parentUserId,
    );

    const invitation = createInvitation({
      userId: parentUserId,
      kind: "parent",
      email,
      studentId: input.studentId,
      createdByUserId: input.actorUserId,
      note: `Parent account for ${student.full_name}`,
    });
    pending.push({
      id: invitation.invitation.id,
      token: invitation.token,
      kind: "parent",
      email,
      recipientName: parentName,
      expiresAt: invitation.invitation.expiresAt,
    });

    recordAudit({
      actorUserId: input.actorUserId,
      action: "parent.create",
      entity: "student_parents",
      entityId: input.studentId,
      detail: "parent account + invitation",
    });
    return true;
  });

  const invitations = await dispatchInvitations(pending, input.mode);
  return { linked, invitations };
}

export function unlinkParent(input: {
  actorUserId: string;
  studentId: string;
  parentUserId: string;
}): void {
  run(
    "DELETE FROM student_parents WHERE student_id = ? AND user_id = ?",
    input.studentId,
    input.parentUserId,
  );
  recordAudit({
    actorUserId: input.actorUserId,
    action: "parent.unlink",
    entity: "student_parents",
    entityId: input.studentId,
    detail: "parent account unlinked",
  });
}

/* ------------------------------------------------------------------ */
/* Access control                                                      */
/* ------------------------------------------------------------------ */

export function setAccountActive(input: {
  actorUserId: string;
  userId: string;
  active: boolean;
}): void {
  const user = one<{ id: string; role: string }>(
    "SELECT id, role FROM users WHERE id = ?",
    input.userId,
  );
  if (!user) {
    throw new AdminActionError("not_found", "That account no longer exists.");
  }
  if (user.role === "admin") {
    throw new AdminActionError("not_found", "Administrator accounts cannot be changed here.");
  }

  const now = new Date().toISOString();
  run(
    "UPDATE users SET deactivated_at = ?, updated_at = ? WHERE id = ?",
    input.active ? null : now,
    now,
    input.userId,
  );
  if (!input.active) {
    run("DELETE FROM sessions WHERE user_id = ?", input.userId);
    revokePendingInvitationsForUser(input.userId, input.actorUserId);
  }
  recordAudit({
    actorUserId: input.actorUserId,
    action: input.active ? "account.activate" : "account.deactivate",
    entity: "users",
    entityId: input.userId,
    detail: input.active ? "account activated" : "account deactivated, sessions cleared",
  });
}

export async function resetAccountAccess(input: {
  actorUserId: string;
  userId: string;
  mode: InviteMode;
}): Promise<IssuedInvitation[]> {
  const user = one<{ id: string; email: string; full_name: string; role: string; deactivated_at: string | null }>(
    "SELECT id, email, full_name, role, deactivated_at FROM users WHERE id = ?",
    input.userId,
  );
  if (!user) {
    throw new AdminActionError("not_found", "That account no longer exists.");
  }
  if (user.deactivated_at) {
    throw new AdminActionError(
      "not_found",
      "Activate the account before issuing a reset link.",
    );
  }

  const created = transaction(() => {
    supersedePendingInvitations(user.id, "reset", input.actorUserId);
    // Account invitations are irrelevant while a reset is pending.
    const invitation = createInvitation({
      userId: user.id,
      kind: "reset",
      email: user.email,
      createdByUserId: input.actorUserId,
      note: "Administrator-issued password reset",
    });
    recordAudit({
      actorUserId: input.actorUserId,
      action: "account.reset_access",
      entity: "users",
      entityId: user.id,
      detail: "password reset link issued",
    });
    return invitation;
  });

  return dispatchInvitations(
    [
      {
        id: created.invitation.id,
        token: created.token,
        kind: "reset",
        email: user.email,
        recipientName: user.full_name,
        expiresAt: created.invitation.expiresAt,
      },
    ],
    input.mode,
  );
}

/* ------------------------------------------------------------------ */
/* Invitation reissue                                                  */
/* ------------------------------------------------------------------ */

export async function reissueInvitation(input: {
  actorUserId: string;
  invitationId: string;
  mode: InviteMode;
}): Promise<IssuedInvitation[]> {
  const invitation = findInvitationById(input.invitationId);
  if (!invitation) {
    throw new AdminActionError("not_found", "That invitation no longer exists.");
  }
  if (invitation.status === "accepted" || invitation.status === "revoked") {
    throw new AdminActionError(
      "not_reissuable",
      "Accepted or revoked invitations cannot be reissued.",
    );
  }

  const user = one<{ id: string; full_name: string; deactivated_at: string | null }>(
    "SELECT id, full_name, deactivated_at FROM users WHERE id = ?",
    invitation.userId,
  );
  if (!user) {
    throw new AdminActionError("not_found", "That account no longer exists.");
  }
  if (user.deactivated_at) {
    // A never-activated account is deactivated by design while onboarding is
    // pending, so its invitation must stay reissuable. Once the account has
    // been used at least once, a deactivation is deliberate and blocks new
    // invitations (a reset link remains the way back in).
    const previouslyUsed = one(
      "SELECT 1 AS used FROM invitations WHERE user_id = ? AND status = 'accepted' LIMIT 1",
      invitation.userId,
    );
    if (invitation.kind === "reset" || previouslyUsed) {
      throw new AdminActionError(
        "not_reissuable",
        "Activate the account before issuing a new link.",
      );
    }
  }

  const created = transaction(() => {
    supersedePendingInvitations(invitation.userId, invitation.kind, input.actorUserId);
    const next = createInvitation({
      userId: invitation.userId,
      kind: invitation.kind,
      email: invitation.email,
      studentId: invitation.studentId,
      createdByUserId: input.actorUserId,
      note: invitation.note,
    });
    recordInvitationEvent({
      invitationId: next.invitation.id,
      event: "resent",
      actorUserId: input.actorUserId,
      detail: "Previous link superseded",
    });
    recordAudit({
      actorUserId: input.actorUserId,
      action: "invitation.reissue",
      entity: "invitations",
      entityId: next.invitation.id,
      detail: `${invitation.kind} invitation reissued`,
    });
    return next;
  });

  return dispatchInvitations(
    [
      {
        id: created.invitation.id,
        token: created.token,
        kind: created.invitation.kind,
        email: created.invitation.email,
        recipientName: user.full_name,
        expiresAt: created.invitation.expiresAt,
      },
    ],
    input.mode,
  );
}
