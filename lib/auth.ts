import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  createHash,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { all, one, run } from "./db";

/**
 * Server-side authentication and authorisation.
 *
 * Every portal page and every mutation calls one of the require* helpers below.
 * Hiding a button in the interface is never treated as a permission check.
 */

export type Role = "student" | "parent" | "teacher" | "admin";

export type AppUser = {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  phone: string | null;
};

export type SessionUser = AppUser & { sessionExpiresAt: string };

export type PortalStudent = {
  id: string;
  fullName: string;
  programme: string;
  level: string;
  joinedOn: string;
  dateOfBirth: string | null;
  guardianName: string | null;
  loginEmail: string;
};

export type TeacherAccount = {
  id: string;
  title: string | null;
  instruments: string | null;
  bio: string | null;
};

type UserRow = {
  id: string;
  email: string;
  password_hash: string;
  full_name: string;
  role: Role;
  phone: string | null;
};

const SESSION_COOKIE = "srikeys_session";
const SELECTED_STUDENT_COOKIE = "srikeys_student";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const STUDENT_COOKIE_PATH = "/portal";

export const roleLabels: Record<Role, string> = {
  student: "Student",
  parent: "Parent / Guardian",
  teacher: "Teacher",
  admin: "Administrator",
};

/* ------------------------------------------------------------------ */
/* Passwords — scrypt with a per-password random salt                 */
/* ------------------------------------------------------------------ */

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, salt, hash] = stored.split(":");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "hex");
  if (expected.length !== 64) return false;
  const candidate = scryptSync(password, salt, 64);
  return timingSafeEqual(candidate, expected);
}

/** Compared against when an email is unknown, so timing does not reveal accounts. */
const DUMMY_HASH = hashPassword("srikeys-timing-placeholder");

/* ------------------------------------------------------------------ */
/* Brute-force throttling (per server process; see the report)         */
/* ------------------------------------------------------------------ */

const attempts = new Map<string, { count: number; resetAt: number }>();
const MAX_ATTEMPTS = 5;
const ATTEMPT_WINDOW_MS = 10 * 60 * 1000;

export function isLoginBlocked(key: string): boolean {
  const entry = attempts.get(key);
  if (!entry) return false;
  if (entry.resetAt <= Date.now()) {
    attempts.delete(key);
    return false;
  }
  return entry.count >= MAX_ATTEMPTS;
}

export function noteLoginFailure(key: string): void {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + ATTEMPT_WINDOW_MS });
    return;
  }
  entry.count += 1;
}

export function clearLoginFailures(key: string): void {
  attempts.delete(key);
}

/* ------------------------------------------------------------------ */
/* Sessions — random token in an HttpOnly cookie, SHA-256 hash in DB   */
/* ------------------------------------------------------------------ */

function tokenHash(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function authenticate(
  email: string,
  password: string,
): Promise<AppUser | null> {
  // A deactivated account is treated exactly like a wrong password: no session
  // is issued and the reason is never disclosed to the caller.
  const row = one<UserRow>(
    `SELECT id, email, password_hash, full_name, role, phone
       FROM users
      WHERE lower(email) = lower(?) AND deactivated_at IS NULL`,
    email.trim(),
  );

  if (!row) {
    verifyPassword(password, DUMMY_HASH);
    return null;
  }

  if (!verifyPassword(password, row.password_hash)) return null;

  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    role: row.role,
    phone: row.phone,
  };
}

export async function createSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);

  // Housekeeping: remove this user's expired sessions before issuing a new one.
  run("DELETE FROM sessions WHERE expires_at <= ?", now.toISOString());

  run(
    "INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
    tokenHash(token),
    userId,
    now.toISOString(),
    expiresAt.toISOString(),
  );

  run("UPDATE users SET last_login_at = ? WHERE id = ?", now.toISOString(), userId);

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const row = one<{
    id: string;
    email: string;
    full_name: string;
    role: Role;
    phone: string | null;
    expires_at: string;
  }>(
    // Deactivation also invalidates sessions that were already open, so a
    // signed-in account loses access on its next request.
    `SELECT u.id, u.email, u.full_name, u.role, u.phone, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ? AND u.deactivated_at IS NULL`,
    tokenHash(token),
  );

  if (!row) return null;

  if (new Date(row.expires_at).getTime() <= Date.now()) {
    run("DELETE FROM sessions WHERE token_hash = ?", tokenHash(token));
    return null;
  }

  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    role: row.role,
    phone: row.phone,
    sessionExpiresAt: row.expires_at,
  };
}

/** Deletes the session row (server-side invalidation) and clears cookies. */
export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    run("DELETE FROM sessions WHERE token_hash = ?", tokenHash(token));
  }
  store.delete(SESSION_COOKIE);
  store.delete(SELECTED_STUDENT_COOKIE);
}

/* ------------------------------------------------------------------ */
/* Student access — a student sees their record, a parent only their   */
/* linked children, an admin sees all (admin UI is a later task).      */
/* ------------------------------------------------------------------ */

export function listStudentsForUser(user: AppUser): PortalStudent[] {
  if (user.role === "student") {
    return all<PortalStudent>(
      `SELECT s.id, s.full_name AS fullName, s.programme, s.level,
              s.joined_on AS joinedOn, s.date_of_birth AS dateOfBirth,
              s.guardian_name AS guardianName, u.email AS loginEmail
         FROM students s
         JOIN users u ON u.id = s.login_user_id
        WHERE s.login_user_id = ?`,
      user.id,
    );
  }

  if (user.role === "parent") {
    return all<PortalStudent>(
      `SELECT s.id, s.full_name AS fullName, s.programme, s.level,
              s.joined_on AS joinedOn, s.date_of_birth AS dateOfBirth,
              s.guardian_name AS guardianName, u.email AS loginEmail
         FROM students s
         JOIN student_parents sp ON sp.student_id = s.id
         JOIN users u ON u.id = s.login_user_id
        WHERE sp.user_id = ?
        ORDER BY s.full_name`,
      user.id,
    );
  }

  if (user.role === "admin") {
    return all<PortalStudent>(
      `SELECT s.id, s.full_name AS fullName, s.programme, s.level,
              s.joined_on AS joinedOn, s.date_of_birth AS dateOfBirth,
              s.guardian_name AS guardianName, u.email AS loginEmail
         FROM students s
         JOIN users u ON u.id = s.login_user_id
        ORDER BY s.full_name`,
    );
  }

  return [];
}

/** Authoritative ownership check used by pages, routes and mutations. */
export function userCanAccessStudent(user: AppUser, studentId: string): boolean {
  if (user.role === "admin") return true;
  if (user.role === "student") {
    return Boolean(
      one<{ id: string }>(
        "SELECT id FROM students WHERE id = ? AND login_user_id = ?",
        studentId,
        user.id,
      ),
    );
  }
  if (user.role === "parent") {
    return Boolean(
      one<{ student_id: string }>(
        "SELECT student_id FROM student_parents WHERE student_id = ? AND user_id = ?",
        studentId,
        user.id,
      ),
    );
  }
  return false;
}

export async function setSelectedStudent(studentId: string): Promise<void> {
  const store = await cookies();
  store.set(SELECTED_STUDENT_COOKIE, studentId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: STUDENT_COOKIE_PATH,
  });
}

export async function requireStudentPortal(): Promise<{
  user: SessionUser;
  students: PortalStudent[];
  student: PortalStudent;
}> {
  const user = await getSessionUser();
  if (!user) redirect("/portal/student/login");
  if (user.role === "teacher") redirect("/portal/teacher");
  if (user.role === "admin") redirect("/portal/admin");
  if (user.role !== "student" && user.role !== "parent") {
    redirect("/portal/student/login");
  }

  const students = listStudentsForUser(user);
  if (students.length === 0) {
    redirect("/portal/student/login?error=unlinked");
  }

  const store = await cookies();
  const selected = store.get(SELECTED_STUDENT_COOKIE)?.value;
  const student = students.find((item) => item.id === selected) ?? students[0];

  return { user, students, student };
}

/* ------------------------------------------------------------------ */
/* Teacher access — scoped by teacher_students on every query          */
/* ------------------------------------------------------------------ */

export function teacherStudents(teacherId: string): PortalStudent[] {
  return all<PortalStudent>(
    `SELECT s.id, s.full_name AS fullName, s.programme, s.level,
            s.joined_on AS joinedOn, s.date_of_birth AS dateOfBirth,
            s.guardian_name AS guardianName, u.email AS loginEmail
       FROM students s
       JOIN teacher_students ts ON ts.student_id = s.id
       JOIN users u ON u.id = s.login_user_id
      WHERE ts.teacher_id = ?
      ORDER BY s.full_name`,
    teacherId,
  );
}

/** The teacher record behind a teacher login, if one exists. */
export function findTeacherAccount(userId: string): TeacherAccount | undefined {
  return one<TeacherAccount>(
    "SELECT id, title, instruments, bio FROM teachers WHERE user_id = ?",
    userId,
  );
}

/**
 * Authoritative "can this account open its own portal?" check.
 *
 * The portal guards and the portal login pages both call this, so their
 * decisions can never disagree (which is what produced the unlinked-account
 * redirect cycle). Account provisioning must create the user and its linked
 * student/teacher record in one transaction, so a live account is never
 * unlinked.
 */
export function accountIsLinked(user: AppUser): boolean {
  if (user.role === "student" || user.role === "parent") {
    return listStudentsForUser(user).length > 0;
  }
  if (user.role === "teacher") return Boolean(findTeacherAccount(user.id));
  return true;
}

export function teacherCanAccessStudent(
  teacherId: string,
  studentId: string,
): boolean {
  return Boolean(
    one<{ student_id: string }>(
      "SELECT student_id FROM teacher_students WHERE teacher_id = ? AND student_id = ?",
      teacherId,
      studentId,
    ),
  );
}

export async function requireTeacherPortal(): Promise<{
  user: SessionUser;
  teacher: TeacherAccount;
  students: PortalStudent[];
}> {
  const user = await getSessionUser();
  if (!user) redirect("/portal/teacher/login");
  if (user.role === "student" || user.role === "parent") {
    redirect("/portal/student");
  }
  if (user.role === "admin") redirect("/portal/admin");
  if (user.role !== "teacher") redirect("/portal/teacher/login");

  const teacher = findTeacherAccount(user.id);
  if (!teacher) redirect("/portal/teacher/login?error=unlinked");

  return { user, teacher, students: teacherStudents(teacher.id) };
}

/* ------------------------------------------------------------------ */
/* Admin access — the whole academy, so the check is role-only         */
/* ------------------------------------------------------------------ */

export async function requireAdminPortal(): Promise<{ user: SessionUser }> {
  const user = await getSessionUser();
  if (!user) redirect("/portal/admin/login");
  if (user.role === "teacher") redirect("/portal/teacher");
  if (user.role === "student" || user.role === "parent") {
    redirect("/portal/student");
  }
  if (user.role !== "admin") redirect("/portal/admin/login");
  return { user };
}
