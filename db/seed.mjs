/**
 * Seeds the shared SriKeys database with clearly labelled demo records.
 * Run with: npm run db:seed
 *
 * Demo accounts (password for all: SriKeys@2026):
 *   aarav@srikeysacademy.com    student
 *   parent@srikeysacademy.com   parent, linked to both students
 *   meera@srikeysacademy.com    student
 *   ananya@srikeysacademy.com   teacher, primary for Aarav + Meera
 *   arjun@srikeysacademy.com    teacher, assigned Meera (piano), not primary
 *   admin@srikeysacademy.com    admin (academy management)
 *
 * Meeting links, receipts, badges and report drafts are demo data.
 * Meeting URLs use a "demo-" code and will not connect to a real room.
 */
import { DatabaseSync } from "node:sqlite";
import { randomBytes, scryptSync, randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { backupBeforeMigrations } from "./backups.mjs";

const root = process.cwd();
const file = process.env.SRIKEYS_DB_PATH ?? path.join(root, ".data", "srikeys.db");
mkdirSync(path.dirname(file), { recursive: true });

const db = new DatabaseSync(file);
db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");

/**
 * Seed guard.
 *
 * Seeding is destructive: it resets 27 tables and writes demo accounts. Once
 * the academy has real accounts in the file, running it would destroy live
 * records, so the script refuses unless SRIKEYS_ALLOW_RESEED=1 is set
 * deliberately for a throwaway database.
 */
const DEMO_EMAILS = new Set([
  "aarav@srikeysacademy.com",
  "parent@srikeysacademy.com",
  "meera@srikeysacademy.com",
  "ananya@srikeysacademy.com",
  "arjun@srikeysacademy.com",
  "admin@srikeysacademy.com",
]);

let existingAccounts = [];
try {
  existingAccounts = db.prepare("SELECT email FROM users").all();
} catch {
  existingAccounts = [];
}

const realAccounts = existingAccounts.filter(
  (account) => !DEMO_EMAILS.has(String(account.email ?? "").toLowerCase()),
);

if (realAccounts.length > 0 && process.env.SRIKEYS_ALLOW_RESEED !== "1") {
  console.error(
    `Refusing to seed: ${realAccounts.length} non-demo account(s) exist in ${file}.`,
  );
  console.error(
    "Seeding resets every table and would delete real records. Use a separate database (SRIKEYS_DB_PATH) for demo data.",
  );
  db.close();
  process.exit(1);
}

db.exec(readFileSync(path.join(root, "db", "schema.sql"), "utf8"));

/** Mirrors the runner in lib/db.ts so the seed also upgrades an older file. */
function applyMigrations() {
  const directory =
    process.env.SRIKEYS_MIGRATIONS_DIR ?? path.join(root, "db", "migrations");
  let files = [];
  try {
    files = readdirSync(directory)
      .filter((name) => name.endsWith(".sql"))
      .sort();
  } catch {
    return;
  }

  const pending = files.filter(
    (name) => !db.prepare("SELECT name FROM _migrations WHERE name = ?").get(name),
  );
  if (pending.length === 0) return;

  const backup = backupBeforeMigrations(file);
  console.log(`Pre-migration backup: ${backup.path}`);

  for (const name of pending) {
    db.exec("PRAGMA foreign_keys = OFF");
    try {
      db.exec("BEGIN IMMEDIATE");
      db.exec(readFileSync(path.join(directory, name), "utf8"));
      db.prepare("INSERT INTO _migrations (name, applied_at) VALUES (?, ?)").run(
        name,
        new Date().toISOString(),
      );
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      db.exec("PRAGMA foreign_keys = ON");
      throw error;
    }
    db.exec("PRAGMA foreign_keys = ON");

    if (db.prepare("PRAGMA foreign_key_check").all().length > 0) {
      throw new Error(`Foreign key violations after applying ${name}`);
    }
  }
}

applyMigrations();

const hashPassword = (password) => {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${hash}`;
};

const PASSWORD = "SriKeys@2026";
const passwordHash = hashPassword(PASSWORD);
const id = () => randomUUID();
const now = new Date();
const iso = (date) => date.toISOString();

// Monday of the current week (UTC), so demo timetables stay relative to today.
const monday = new Date(
  Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() - ((now.getUTCDay() + 6) % 7),
  ),
);
const at = (dayOffset, hour, minute = 0) => {
  const d = new Date(monday);
  d.setUTCDate(d.getUTCDate() + dayOffset);
  d.setUTCHours(hour, minute, 0, 0);
  return iso(d);
};
const plusDays = (days, hour = 12) => {
  const d = new Date(now);
  d.setUTCDate(d.getUTCDate() + days);
  d.setUTCHours(hour, 0, 0, 0);
  return iso(d);
};
const rubric = (score, comment) => JSON.stringify({ score, comment });

function reset() {
  const tables = [
    "sessions",
    "audit_log",
    "announcement_reads",
    "homework_files",
    "homework_links",
    "files",
    "payments",
    "fee_adjustments",
    "receipts",
    "fees",
    "feedback",
    "progress_reports",
    "homework_assignments",
    "homework",
    "attendance",
    "class_sessions",
    "enrollments",
    "fee_plans",
    "resources",
    "achievements",
    "announcements",
    "teacher_students",
    "student_parents",
    "teachers",
    "students",
    "courses",
    "users",
  ];
  for (const table of tables) db.exec(`DELETE FROM ${table};`);
}

reset();

const insertUser = db.prepare(
  `INSERT INTO users (id, email, password_hash, full_name, role, phone, created_at, updated_at)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
);
const insertStudent = db.prepare(
  `INSERT INTO students (id, login_user_id, full_name, date_of_birth, programme, level, joined_on, guardian_name, notes, contact_email)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
);
const insertTeacher = db.prepare(
  `INSERT INTO teachers (id, user_id, title, instruments, bio) VALUES (?, ?, ?, ?, ?)`,
);
const insertCourse = db.prepare(
  `INSERT INTO courses (id, slug, title, level, description, duration_minutes, fee_paise, instrument, sort_order)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
);
const insertPlan = db.prepare(
  `INSERT INTO fee_plans (id, student_id, course_id, label, amount_paise, instalments,
                          billing_day, discount_paise, discount_note, active, created_at)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
);
const insertEnrollment = db.prepare(
  `INSERT INTO enrollments (id, student_id, course_id, teacher_id, fee_plan_id, started_on, status)
   VALUES (?, ?, ?, ?, ?, ?, 'active')`,
);
const insertSession = db.prepare(
  `INSERT INTO class_sessions (
     id, course_id, teacher_id, student_id, starts_at, ends_at, topic, location,
     status, session_type, meeting_url, meeting_provider, rescheduled_from_id,
     cancellation_reason, cancelled_by_user_id, created_by_user_id,
     notes_for_student, duration_minutes, created_at, updated_at
   ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
);
const insertAttendance = db.prepare(
  `INSERT INTO attendance (id, session_id, student_id, status, note, marked_by, marked_at, updated_at)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
);
const insertHomework = db.prepare(
  `INSERT INTO homework (id, course_id, teacher_id, title, instructions, student_instructions,
                         due_at, status, created_at, updated_at)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
);
const insertHomeworkLink = db.prepare(
  `INSERT INTO homework_links (id, homework_id, label, url, kind, sort_order)
   VALUES (?, ?, ?, ?, ?, ?)`,
);
const insertAssignment = db.prepare(
  `INSERT INTO homework_assignments (id, homework_id, student_id, status, submitted_at,
                                     teacher_comment, submission_note, due_at)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
);
const insertReport = db.prepare(
  `INSERT INTO progress_reports (
     id, student_id, teacher_id, kind, period_label, quarter, period_start, period_end,
     summary, strengths, focus, rating, technical_skills, sight_reading, rhythm,
     musical_expression, repertoire, music_theory, practice_consistency,
     next_quarter_goals, attendance_summary, status, published_at,
     reviewed_by_user_id, reviewed_at, created_at, updated_at
   ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
);
const insertFeedback = db.prepare(
  `INSERT INTO feedback (id, student_id, teacher_id, session_id, kind, visibility, subject,
                         body, created_at, updated_at)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
);
const insertFee = db.prepare(
  `INSERT INTO fees (id, student_id, fee_plan_id, invoice_no, description, amount_paise,
                     subtotal_paise, discount_paise, adjustment_paise, paid_paise,
                     currency, due_on, status, paid_on, method, created_by_user_id,
                     created_at, updated_at)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'INR', ?, ?, ?, ?, ?, ?, ?)`,
);
const insertAdjustment = db.prepare(
  `INSERT INTO fee_adjustments (id, fee_id, kind, amount_paise, reason, created_by_user_id, created_at)
   VALUES (?, ?, ?, ?, ?, ?, ?)`,
);
const insertPayment = db.prepare(
  `INSERT INTO payments (id, fee_id, student_id, amount_paise, paid_on, method, reference,
                         recorded_by_user_id, created_at)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
);
const insertReceipt = db.prepare(
  `INSERT INTO receipts (id, payment_id, fee_id, receipt_no, amount_paise, method, issued_on, created_at)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
);
const insertResource = db.prepare(
  `INSERT INTO resources (id, teacher_id, student_id, course_id, title, description, kind, url,
                          category, level, instrument, audience, is_published, sort_order,
                          created_at, updated_at)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
);
const insertAchievement = db.prepare(
  `INSERT INTO achievements (id, student_id, title, detail, awarded_on, category, badge_code,
                             points, awarded_by_user_id)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
);
const insertAnnouncement = db.prepare(
  `INSERT INTO announcements (id, title, body, audience, author_user_id, published_at,
                               status, pinned, updated_at)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
);

const ids = {
  uAarav: id(),
  uMeera: id(),
  uParent: id(),
  uAnanya: id(),
  uArjun: id(),
  sAarav: id(),
  sMeera: id(),
  tAnanya: id(),
  tArjun: id(),
  piano: id(),
  theory: id(),
  keyboard: id(),
  repertoire: id(),
  planAarav: id(),
  planMeera: id(),
};

insertUser.run(ids.uAarav, "aarav@srikeysacademy.com", passwordHash, "Aarav Sharma", "student", "+91 90000 00001", iso(now), iso(now));
insertUser.run(ids.uMeera, "meera@srikeysacademy.com", passwordHash, "Meera Nair", "student", "+91 90000 00002", iso(now), iso(now));
insertUser.run(ids.uParent, "parent@srikeysacademy.com", passwordHash, "Priya Sharma", "parent", "+91 90000 00003", iso(now), iso(now));
insertUser.run(ids.uAnanya, "ananya@srikeysacademy.com", passwordHash, "Ananya Rao", "teacher", "+91 90000 00004", iso(now), iso(now));
insertUser.run(ids.uArjun, "arjun@srikeysacademy.com", passwordHash, "Arjun Menon", "teacher", "+91 90000 00005", iso(now), iso(now));
// Demo administrator. Real administrators are provisioned by the academy.
insertUser.run(id(), "admin@srikeysacademy.com", passwordHash, "SriKeys Admin", "admin", "+91 90000 00006", iso(now), iso(now));

insertStudent.run(ids.sAarav, ids.uAarav, "Aarav Sharma", "2016-04-12", "Piano · Beginner", "Grade 1", "2025-06-14", "Priya Sharma", "Demo student record. Replace before launch.", "aarav@srikeysacademy.com");
insertStudent.run(ids.sMeera, ids.uMeera, "Meera Nair", "2013-09-03", "Piano · Intermediate", "Grade 3", "2024-01-20", "Lakshmi Nair", "Demo student record. Replace before launch.", "meera@srikeysacademy.com");

db.prepare("INSERT INTO student_parents (student_id, user_id, relationship) VALUES (?, ?, ?)").run(ids.sAarav, ids.uParent, "Mother");
db.prepare("INSERT INTO student_parents (student_id, user_id, relationship) VALUES (?, ?, ?)").run(ids.sMeera, ids.uParent, "Guardian");

insertTeacher.run(ids.tAnanya, ids.uAnanya, "Principal · Piano", "Piano, Music Theory", "Demo teacher record.");
insertTeacher.run(ids.tArjun, ids.uArjun, "Piano & Keyboard", "Piano, Keyboard", "Demo teacher record.");

// Primary teacher owns progress reports and quarterly assessments.
db.prepare("INSERT INTO teacher_students (teacher_id, student_id, assigned_on, is_primary) VALUES (?, ?, ?, 1)").run(ids.tAnanya, ids.sAarav, "2025-06-14");
db.prepare("INSERT INTO teacher_students (teacher_id, student_id, assigned_on, is_primary) VALUES (?, ?, ?, 1)").run(ids.tAnanya, ids.sMeera, "2024-01-20");
db.prepare("INSERT INTO teacher_students (teacher_id, student_id, assigned_on, is_primary) VALUES (?, ?, ?, 0)").run(ids.tArjun, ids.sMeera, "2025-03-02");

insertCourse.run(ids.piano, "piano-foundations", "Piano Foundations", "Beginner", "Secure technique, note reading and first repertoire.", 45, 450000, "Piano", 1);
insertCourse.run(ids.theory, "music-theory-grade-2", "Music Theory · Grade 2", "Grade 2", "Scales, intervals, rhythm and aural skills.", 60, 300000, "Music Theory", 2);
insertCourse.run(ids.keyboard, "keyboard-improvisation", "Keyboard & Improvisation", "All levels", "Chords, accompaniment and improvisation.", 45, 420000, "Keyboard", 3);
insertCourse.run(ids.repertoire, "western-classical-repertoire", "Western Classical Repertoire", "Grade 3+", "Stylistic study of classical repertoire.", 60, 500000, "Piano", 4);

insertPlan.run(ids.planAarav, ids.sAarav, ids.piano, "Piano Foundations · monthly", 450000, 1, 5, 0, null, 1, iso(now));
insertPlan.run(ids.planMeera, ids.sMeera, ids.repertoire, "Repertoire · monthly", 500000, 1, 5, 50000, "Sibling discount on the second enrolment", 1, iso(now));

insertEnrollment.run(id(), ids.sAarav, ids.piano, ids.tAnanya, ids.planAarav, "2025-06-14");
insertEnrollment.run(id(), ids.sAarav, ids.theory, ids.tAnanya, null, "2025-08-01");
insertEnrollment.run(id(), ids.sMeera, ids.piano, ids.tArjun, null, "2024-01-20");
insertEnrollment.run(id(), ids.sMeera, ids.repertoire, ids.tAnanya, ids.planMeera, "2024-01-20");

/* ---------------- Classes ----------------
 * Past sessions carry attendance; future ones are upcoming. One session of
 * each richer state exists so the calendar can be reviewed end to end.
 */
const studentSlug = {
  [ids.sAarav]: "aarav",
  [ids.sMeera]: "meera",
};
const sessions = [];

function addSession({
  student,
  teacher,
  course,
  day,
  hour,
  minute = 0,
  topic,
  location = "Online",
  status,
  type = "regular",
  attendanceStatus,
  note,
  rescheduledFrom,
  cancellationReason,
  meetingUrl,
  notes,
}) {
  const sessionId = id();
  const resolvedStatus = status ?? (attendanceStatus ? "completed" : "scheduled");
  const startsAt = at(day, hour, minute);
  const endsAt = new Date(new Date(startsAt).getTime() + 45 * 60000).toISOString();
  const online = location === "Online";
  const link =
    resolvedStatus === "cancelled"
      ? null
      : meetingUrl ??
        (online
          ? `https://meet.google.com/demo-${studentSlug[student]}-${day}-${hour}`
          : null);
  const teacherUser = teacher === ids.tAnanya ? ids.uAnanya : ids.uArjun;

  insertSession.run(
    sessionId,
    course,
    teacher,
    student,
    startsAt,
    endsAt,
    topic,
    location,
    resolvedStatus,
    type,
    link,
    link ? "Google Meet" : null,
    rescheduledFrom ?? null,
    cancellationReason ?? null,
    cancellationReason ? teacherUser : null,
    teacherUser,
    notes ?? null,
    45,
    startsAt,
    startsAt,
  );
  sessions.push(sessionId);

  if (attendanceStatus) {
    insertAttendance.run(id(), sessionId, student, attendanceStatus, note ?? null, teacherUser, startsAt, startsAt);
  }
  return sessionId;
}

addSession({ student: ids.sAarav, teacher: ids.tAnanya, course: ids.piano, day: 0, hour: 10, minute: 30, topic: "C major scale and hand shape", attendanceStatus: "present", notes: "Bring the new scale sheet." });
const aaravMon = sessions.at(-1);
addSession({ student: ids.sAarav, teacher: ids.tAnanya, course: ids.piano, day: 2, hour: 10, minute: 30, topic: "Two-hand coordination", attendanceStatus: "late", note: "Joined 8 minutes late." });
addSession({ student: ids.sAarav, teacher: ids.tAnanya, course: ids.theory, day: 4, hour: 12, minute: 0, topic: "Intervals by ear", attendanceStatus: "present" });
addSession({ student: ids.sAarav, teacher: ids.tAnanya, course: ids.piano, day: 7, hour: 10, minute: 30, topic: "Repertoire: Minuet in G" });
addSession({ student: ids.sAarav, teacher: ids.tAnanya, course: ids.theory, day: 9, hour: 12, minute: 0, topic: "Rhythm reading" });

addSession({ student: ids.sMeera, teacher: ids.tAnanya, course: ids.repertoire, day: 1, hour: 13, minute: 0, topic: "Chopin: phrasing and pedal", location: "Studio", attendanceStatus: "present" });
addSession({ student: ids.sMeera, teacher: ids.tArjun, course: ids.piano, day: 3, hour: 13, minute: 0, topic: "Scales in thirds", location: "Studio", attendanceStatus: "present" });
addSession({ student: ids.sMeera, teacher: ids.tAnanya, course: ids.repertoire, day: 8, hour: 13, minute: 0, topic: "Contrast and dynamics", location: "Studio" });
addSession({ student: ids.sMeera, teacher: ids.tArjun, course: ids.piano, day: 10, hour: 13, minute: 0, topic: "Czerny study no. 3", location: "Studio" });

// Extra class requested by the family.
addSession({ student: ids.sAarav, teacher: ids.tAnanya, course: ids.piano, day: 5, hour: 15, minute: 0, topic: "Extra: exam pieces run-through", type: "extra", notes: "Extra class added for exam preparation." });

// Cancelled by the teacher.
addSession({ student: ids.sAarav, teacher: ids.tAnanya, course: ids.theory, day: 6, hour: 12, minute: 0, topic: "Cadences", status: "cancelled", cancellationReason: "Teacher unavailable — rescheduled to Monday." });

// Rescheduled pair: the cancelled original and its replacement, linked.
const originalId = addSession({ student: ids.sAarav, teacher: ids.tAnanya, course: ids.piano, day: 8, hour: 10, minute: 30, topic: "Minuet in G — second half", status: "cancelled", cancellationReason: "Moved at the family's request." });
addSession({ student: ids.sAarav, teacher: ids.tAnanya, course: ids.piano, day: 11, hour: 11, minute: 0, topic: "Minuet in G — second half", status: "scheduled", type: "reschedule", rescheduledFrom: originalId, notes: "Replacement for the cancelled Monday class." });

// Missed: the student did not join and no replacement was booked.
addSession({ student: ids.sMeera, teacher: ids.tArjun, course: ids.piano, day: -4, hour: 13, minute: 0, topic: "Czerny study — review", status: "missed", location: "Studio", notes: "Student did not attend." });

/* ---------------- Homework ---------------- */
function addHomework({ student, teacher, course, title, instructions, studentInstructions, dueIn, status, submitted, submissionNote, comment, links = [] }) {
  const homeworkId = id();
  const createdAt = iso(now);
  insertHomework.run(
    homeworkId,
    course,
    teacher,
    title,
    instructions,
    studentInstructions ?? instructions,
    plusDays(dueIn, 12),
    "published",
    createdAt,
    createdAt,
  );
  links.forEach((link, index) =>
    insertHomeworkLink.run(id(), homeworkId, link.label, link.url, link.kind ?? "link", index),
  );
  insertAssignment.run(
    id(),
    homeworkId,
    student,
    status,
    submitted ? iso(now) : null,
    comment ?? null,
    submissionNote ?? null,
    plusDays(dueIn, 12),
  );
}

addHomework({
  student: ids.sAarav,
  teacher: ids.tAnanya,
  course: ids.piano,
  title: "C major scale, hands separately",
  instructions: "Two octaves, slow and even. Play each hand three times with the metronome at 60.",
  studentInstructions: "Slow and even — three rounds per hand with the metronome at 60.",
  dueIn: -2,
  status: "assigned",
});
addHomework({
  student: ids.sAarav,
  teacher: ids.tAnanya,
  course: ids.piano,
  title: "Minuet in G — first eight bars",
  instructions: "Learn the right hand only. Mark the fingering in pencil before playing.",
  dueIn: 3,
  status: "submitted",
  submitted: true,
  submissionNote: "Practised the first eight bars. Bars 6–7 still need slow work.",
});
addHomework({
  student: ids.sAarav,
  teacher: ids.tAnanya,
  course: ids.theory,
  title: "Interval recognition worksheet",
  instructions: "Complete exercises 1–10 and write the interval name above each pair of notes.",
  dueIn: 5,
  status: "assigned",
  links: [
    { label: "Reference: interval lessons on musictheory.net", url: "https://www.musictheory.net/lessons", kind: "reference" },
  ],
});
addHomework({
  student: ids.sMeera,
  teacher: ids.tArjun,
  course: ids.piano,
  title: "Czerny study — bars 1–16",
  instructions: "Practise slowly with a relaxed wrist. Increase the tempo only when the sixteenths are even.",
  dueIn: 2,
  status: "assigned",
});
addHomework({
  student: ids.sMeera,
  teacher: ids.tAnanya,
  course: ids.repertoire,
  title: "Pedal study for the Chopin prelude",
  instructions: "Change the pedal on each harmony change. Record one run-through on your phone.",
  dueIn: -4,
  status: "completed",
  submitted: true,
  submissionNote: "Recorded one run-through and uploaded it for review.",
  comment: "Pedal changes are clean now — well prepared.",
  links: [
    { label: "Public-domain score on IMSLP", url: "https://imslp.org/", kind: "sheet_music" },
  ],
});

/* ---------------- Feedback and lesson notes ---------------- */
insertFeedback.run(id(), ids.sAarav, ids.tAnanya, aaravMon, "lesson", "shared", "Lesson note", "Aarav's hand shape is settling well. The right wrist still lifts on the fifth finger — watch for that in the scale this week.", at(0, 11, 20), at(0, 11, 20));
insertFeedback.run(id(), ids.sAarav, ids.tAnanya, null, "feedback", "shared", "Monthly feedback", "Good progress reading notes in the treble clef. Next month we will begin simple two-hand coordination.", at(-3, 12, 0), at(-3, 12, 0));
insertFeedback.run(id(), ids.sMeera, ids.tArjun, null, "lesson", "shared", "Lesson note", "Meera is playing the Czerny study with a much more even touch. Keep the tempo steady at 72 this week.", at(-1, 14, 0), at(-1, 14, 0));
insertFeedback.run(id(), ids.sMeera, ids.tAnanya, null, "feedback", "shared", "Monthly feedback", "Musical phrasing is developing nicely. Work on the dynamic contrast between the two themes.", at(-6, 15, 0), at(-6, 15, 0));

// Private teacher notes — never visible to students or parents.
insertFeedback.run(id(), ids.sAarav, ids.tAnanya, aaravMon, "lesson", "private", "Internal note", "Discuss the exam timeline with Priya before mentioning it to Aarav. He is anxious about performing.", at(0, 11, 25), at(0, 11, 25));
insertFeedback.run(id(), ids.sMeera, ids.tArjun, null, "lesson", "private", "Internal note", "Consider moving Meera to a longer lesson slot after the recital — she needs more time on repertoire.", at(-1, 14, 10), at(-1, 14, 10));

/* ---------------- Progress reports ---------------- */
insertReport.run(
  id(), ids.sAarav, ids.tAnanya, "monthly", "October 2026", null, null, null,
  "Aarav has built a reliable practice habit and now reads simple treble-clef melodies without help. Two-hand coordination is the next focus.",
  "Steady practice routine; confident note reading",
  "Two-hand coordination; keeping the wrist relaxed",
  "Progressing well",
  null, null, null, null, null, null, null,
  null, null, "published", "2026-11-02", ids.uAnanya, "2026-11-02", "2026-11-02", "2026-11-02",
);
insertReport.run(
  id(), ids.sAarav, ids.tAnanya, "quarterly", "Quarter 3 · 2026", "Q3 2026", "2026-07-01", "2026-09-30",
  "A secure first term. Technique and reading have both improved, and lesson attendance has been consistent. Repertoire is ready for a short informal performance.",
  "Technique; rhythm; lesson engagement",
  "Dynamic control; performing for others",
  "Meets expectations",
  rubric(3, "Secure five-finger technique; hand shape improving."),
  rubric(3, "Reads treble clef confidently; bass clef still slow."),
  rubric(4, "Claps and plays dotted rhythms accurately."),
  rubric(2, "Plays accurately but with limited dynamic contrast."),
  rubric(3, "Minuet in G prepared to a steady standard."),
  rubric(3, "Knows note values and simple intervals."),
  rubric(3, "Practises four days a week on average."),
  "Two-hand coordination; one prepared performance piece; bass-clef reading.",
  "12 of 13 scheduled lessons attended.",
  "published", "2026-10-05", ids.uAnanya, "2026-10-05", "2026-10-01", "2026-10-05",
);
insertReport.run(
  id(), ids.sMeera, ids.tArjun, "monthly", "October 2026", null, null, null,
  "Meera is preparing a classical repertoire piece with attention to phrasing and pedal. Technique work in scales is improving her evenness.",
  "Musical phrasing; expressive playing",
  "Evenness in faster passages; pedal clarity",
  "Strong progress",
  null, null, null, null, null, null, null,
  null, null, "published", "2026-11-02", ids.uAnanya, "2026-11-02", "2026-11-02", "2026-11-02",
);
insertReport.run(
  id(), ids.sMeera, ids.tAnanya, "quarterly", "Quarter 3 · 2026", "Q3 2026", "2026-07-01", "2026-09-30",
  "A musically mature term. Meera is ready for grade examination preparation and should begin structured sight-reading practice.",
  "Interpretation; aural awareness",
  "Sight-reading; exam stamina",
  "Exceeding expectations",
  rubric(4, "Even, relaxed technique at speed."),
  rubric(2, "Accurate but hesitant when reading at sight."),
  rubric(4, "Complex rhythms secure."),
  rubric(4, "Shapes phrases with intent and colour."),
  rubric(4, "Chopin prelude prepared to performance standard."),
  rubric(3, "Theory knowledge applied in playing."),
  rubric(4, "Practises five or six days a week."),
  "Grade examination repertoire; weekly sight-reading; exam stamina.",
  "18 of 18 scheduled lessons attended.",
  "published", "2026-10-05", ids.uAnanya, "2026-10-05", "2026-10-01", "2026-10-05",
);

// Working reports: one draft, one submitted and awaiting authorised review.
insertReport.run(
  id(), ids.sAarav, ids.tAnanya, "quarterly", "Quarter 4 · 2026", "Q4 2026", "2026-10-01", "2026-12-31",
  "Draft in progress. Two-hand coordination has improved and the Minuet is nearly performance-ready.",
  "Two-hand coordination; steady practice",
  "Dynamic control; confidence performing",
  null,
  rubric(3, "Both hands together at a slow tempo."),
  rubric(3, "Treble clef secure; bass clef improving."),
  rubric(4, "Rhythm steady with the metronome."),
  rubric(2, "Dynamics still flat in performance."),
  rubric(3, "Minuet in G nearly ready."),
  rubric(3, "Intervals by ear improving."),
  rubric(3, "Four practice sessions a week."),
  "Perform the Minuet; introduce bass-clef pieces; add one dynamic study.",
  null,
  "draft", null, null, null, iso(now), iso(now),
);
insertReport.run(
  id(), ids.sMeera, ids.tAnanya, "quarterly", "Quarter 4 · 2026", "Q4 2026", "2026-10-01", "2026-12-31",
  "Meera has begun grade examination preparation and is working on sight-reading confidence.",
  "Interpretation; aural awareness",
  "Sight-reading under time pressure",
  null,
  rubric(4, "Technique secure at exam tempo."),
  rubric(3, "Sight-reading improving with daily practice."),
  rubric(4, "Rhythm secure in complex passages."),
  rubric(4, "Expressive, thoughtful playing."),
  rubric(4, "Exam programme prepared."),
  rubric(3, "Theory Grade 2 standard."),
  rubric(4, "Practises most days."),
  "Complete a mock exam; build sight-reading speed; polish the programme.",
  "All scheduled lessons attended so far this quarter.",
  "submitted", null, null, null, iso(now), iso(now),
);

/* ---------------- Fees, payments and receipts ---------------- */
function addFee({ student, plan, invoiceNo, description, subtotal, discount = 0, adjustment = 0, dueOn, status, method = null }) {
  const feeId = id();
  const amount = subtotal - discount + adjustment;
  insertFee.run(
    feeId, student, plan, invoiceNo, description, amount, subtotal, discount, adjustment,
    0, dueOn, status, null, method, ids.uAnanya, iso(now), iso(now),
  );
  return feeId;
}

function addPayment({ feeId, student, amount, paidOn, method, reference, receiptNo }) {
  const paymentId = id();
  insertPayment.run(paymentId, feeId, student, amount, paidOn, method, reference, ids.uAnanya, iso(now));
  insertReceipt.run(id(), paymentId, feeId, receiptNo, amount, method, paidOn, iso(now));
  db.prepare("UPDATE fees SET paid_paise = paid_paise + ?, status = CASE WHEN paid_paise + ? >= amount_paise THEN 'paid' ELSE status END, paid_on = ?, method = ? WHERE id = ?").run(amount, amount, paidOn, method, feeId);
  return paymentId;
}

const aaravOct = addFee({
  student: ids.sAarav,
  plan: ids.planAarav,
  invoiceNo: "INV-2026-014",
  description: "Piano Foundations — October 2026",
  subtotal: 450000,
  dueOn: "2026-10-05",
  status: "paid",
});
addPayment({ feeId: aaravOct, student: ids.sAarav, amount: 450000, paidOn: "2026-10-03", method: "UPI", reference: "UPI-8842019", receiptNo: "RCPT-2026-014" });

addFee({
  student: ids.sAarav,
  plan: ids.planAarav,
  invoiceNo: "INV-2026-021",
  description: "Piano Foundations — November 2026",
  subtotal: 450000,
  dueOn: "2026-11-30",
  status: "due",
});

const aaravDec = addFee({
  student: ids.sAarav,
  plan: ids.planAarav,
  invoiceNo: "INV-2026-028",
  description: "Piano Foundations — December 2026",
  subtotal: 450000,
  discount: 50000,
  dueOn: "2026-12-31",
  status: "due",
});
insertAdjustment.run(id(), aaravDec, "discount", 50000, "Sibling discount approved by the academy.", ids.uAnanya, iso(now));

const meeraOct = addFee({
  student: ids.sMeera,
  plan: ids.planMeera,
  invoiceNo: "INV-2026-015",
  description: "Western Classical Repertoire — October 2026",
  subtotal: 500000,
  dueOn: "2026-10-05",
  status: "paid",
});
addPayment({ feeId: meeraOct, student: ids.sMeera, amount: 500000, paidOn: "2026-10-04", method: "Bank transfer", reference: "NEFT-77120", receiptNo: "RCPT-2026-015" });

const meeraNov = addFee({
  student: ids.sMeera,
  plan: ids.planMeera,
  invoiceNo: "INV-2026-022",
  description: "Western Classical Repertoire — November 2026",
  subtotal: 500000,
  dueOn: "2026-11-30",
  status: "due",
});
// Partial payment: one instalment received, balance still due.
addPayment({ feeId: meeraNov, student: ids.sMeera, amount: 250000, paidOn: "2026-11-10", method: "UPI", reference: "UPI-9021554", receiptNo: "RCPT-2026-022" });

/* ---------------- Music Library ---------------- */
insertResource.run(id(), ids.tAnanya, null, null, "Reading the grand staff", "A short lesson on treble and bass clefs, ledger lines and reading both hands together.", "link", "https://www.musictheory.net/lessons", "lesson", "Beginner", "Piano", "all", 1, 1, iso(now), iso(now));
insertResource.run(id(), ids.tAnanya, null, ids.theory, "Interval recognition worksheet", "Printable worksheet used in this term's theory lessons.", "pdf", null, "theory", "Grade 2", "Music Theory", "course", 1, 2, iso(now), iso(now));
insertResource.run(id(), null, null, null, "C major scale — fingering chart", "Standard two-octave fingering for both hands, with the thumb-under notes marked.", "pdf", null, "scales", "Beginner", "Piano", "all", 1, 3, iso(now), iso(now));
insertResource.run(id(), null, null, ids.repertoire, "Reference: IMSLP public-domain scores", "Public-domain classical scores for repertoire study.", "link", "https://imslp.org/", "sheet_music", "Grade 3+", "Piano", "course", 1, 4, iso(now), iso(now));
insertResource.run(id(), null, null, null, "Composers: Bach, Mozart, Chopin", "Short listening guide to three composers and one piece to start with from each.", "link", "https://www.classicfm.com/composers/", "composers", "All levels", null, "all", 1, 5, iso(now), iso(now));
insertResource.run(id(), null, null, null, "A short history of western music", "From plainchant to the twentieth century in six listening stops.", "link", "https://www.classicfm.com/discover-music/periods-genres/", "history", "All levels", null, "all", 1, 6, iso(now), iso(now));
insertResource.run(id(), null, null, null, "Sight-reading: five minutes a day", "How to practise sight-reading without memorising, plus a daily routine.", "link", "https://www.musictheory.net/exercises", "sight_reading", "All levels", "Piano", "all", 1, 7, iso(now), iso(now));
insertResource.run(id(), ids.tAnanya, null, ids.piano, "Technique: relaxed wrist and rounded hand", "A demonstration of the hand shape used in lessons, with three exercises.", "video", null, "technique", "Beginner", "Piano", "course", 1, 8, iso(now), iso(now));
insertResource.run(id(), ids.tAnanya, ids.sAarav, ids.piano, "Practice video · C major scale, two octaves", "Demonstration of the scale at 60 bpm from the teacher's camera.", "video", null, "technique", "Beginner", "Piano", "student", 1, 9, iso(now), iso(now));

/* ---------------- Rewards ---------------- */
insertAchievement.run(id(), ids.sAarav, "First academy recital", "Played two pieces at the informal recital.", "2026-06-14", "milestone", "recital-first", 50, ids.uAnanya);
insertAchievement.run(id(), ids.sAarav, "Seven-day practice streak", "Practised every day for a week.", "2026-11-09", "streak", "streak-7", 20, ids.uAnanya);
insertAchievement.run(id(), ids.sMeera, "Grade 3 piano — distinction", "Examination result recorded by the academy.", "2026-08-22", "award", "grade3-distinction", 100, ids.uAnanya);
insertAchievement.run(id(), ids.sMeera, "Thirty-day practice streak", "Practised every day for a month.", "2026-10-30", "streak", "streak-30", 60, ids.uAnanya);

/* ---------------- Announcements ---------------- */
insertAnnouncement.run(id(), "Demo announcement · Term dates to be confirmed", "This is sample content for reviewing the portal. Real academy announcements will replace it before launch.", "students", ids.uAnanya, "2026-11-15", "published", 1, "2026-11-15");
insertAnnouncement.run(id(), "Demo announcement · Recital planning", "Sample announcement shown to demonstrate the portal layout. No real event has been scheduled.", "all", ids.uAnanya, "2026-11-10", "published", 0, "2026-11-10");
insertAnnouncement.run(id(), "Demo announcement · Teacher briefing", "Sample teacher-facing announcement for portal review only.", "teachers", ids.uAnanya, "2026-11-12", "published", 0, "2026-11-12");
insertAnnouncement.run(id(), "Draft announcement · not yet published", "This draft exists so the portal can be checked for leaking unpublished announcements.", "all", ids.uAnanya, "2026-11-18", "draft", 0, "2026-11-18");

insertAnnouncement.run(id(), "Demo announcement · Parent–teacher meetings", "Guardian-only sample notice: meetings are booked through the academy office. Shown to confirm the parent audience works.", "parents", ids.uAnanya, "2026-11-20", "published", 0, "2026-11-20");

/* ---------------- Academy calendar ---------------- */
const insertEvent = db.prepare(
  "INSERT INTO calendar_events (id, title, description, kind, starts_at, ends_at, all_day, audience, location, created_by_user_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
);
insertEvent.run(id(), "Winter recital", "Informal recital for all students and families. Two pieces per student.", "performance", "2026-12-20T17:00:00+05:30", "2026-12-20T19:00:00+05:30", 0, "all", "Academy hall", ids.uAnanya, iso(now), iso(now));
insertEvent.run(id(), "Grade examinations", "Practical and theory examinations for students entering the next grade.", "exam", "2026-12-12T10:00:00+05:30", "2026-12-12T13:00:00+05:30", 0, "students", "Academy hall", ids.uAnanya, iso(now), iso(now));
insertEvent.run(id(), "Parent–teacher meetings", "Fifteen-minute slots with each child's teacher. Booking through the office.", "event", "2026-12-05T16:00:00+05:30", "2026-12-05T19:00:00+05:30", 0, "parents", null, ids.uAnanya, iso(now), iso(now));
insertEvent.run(id(), "Academy holiday", "The academy is closed for the day. No classes are scheduled.", "holiday", "2026-12-25T00:00:00+05:30", null, 1, "all", null, ids.uAnanya, iso(now), iso(now));

/* ---------------- Report card grades (demo) ---------------- */
const demoGrades = [
  ["attendance", "excellent", "Attends consistently and arrives ready to play."],
  ["sight_reading", "very_good", "Reads short passages steadily; keep counting aloud."],
  ["aural", "good", "Recognises intervals within the octave."],
  ["musical_expression", "very_good", "Phrasing is shaping up nicely in the slow pieces."],
  ["theory", "good", "Key signatures and simple cadences are secure."],
  ["practical", "excellent", "Both hands together without hesitation."],
  ["technique", "very_good", "Rounded hand shape; relax the wrist in faster passages."],
];
const insertGrade = db.prepare(
  "INSERT OR IGNORE INTO report_card_grades (id, report_id, category, grade, comment, created_at) VALUES (?, ?, ?, ?, ?, ?)",
);
for (const report of db.prepare("SELECT id FROM progress_reports WHERE status = 'published'").all()) {
  for (const [category, grade, comment] of demoGrades) {
    insertGrade.run(id(), report.id, category, grade, comment, iso(now));
  }
}

const counts = db
  .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
  .all()
  .map((row) => `${row.name}=${db.prepare(`SELECT COUNT(*) AS n FROM "${row.name}"`).get().n}`);

console.log(`Seeded ${file}`);
console.log(`Demo password for all accounts: ${PASSWORD}`);
console.log(counts.join("  "));
db.close();
