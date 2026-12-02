# SriKeys Academy — Developer Handover

**Prepared:** 29 November 2026
**Project:** SriKeys Academy website, portals and academy management system
**Handover type:** source code + documentation only. No deployment, no database migration, no functional change was made while preparing this package.

---

## 1. What this document covers

This is the technical handover for the SriKeys Academy application. It describes:

- what is built and verified, and what is still pending;
- the technology stack, folder structure and database;
- how to install and run the project locally;
- the three private portals, the public website and the shared authentication model;
- every API route and the modules that hold the business rules;
- the remaining Stage 8 work, Stage 9 (content management), Stage 10 (deployment preparation) and Stage 11 (launch);
- known limitations and outstanding issues.

The companion archive `srikeys-source-handoff.zip` contains the sanitised source code. It deliberately **does not** contain any database, upload, secret, build output or screenshot.

> **Status language used here:** *Implemented* means the feature exists in source and was exercised during the Stage 8 test runs. *Pending* means a placeholder or no implementation exists. Nothing in this document should be read as a launch-readiness claim.

---

## 2. Current status at a glance

| Area | State |
|---|---|
| Public website (marketing pages, blog, gallery, contact, SEO routes) | Implemented |
| Student & Parent Portal | Implemented (all navigation pages) |
| Teacher Portal | Implemented (all 14 navigation pages) |
| Admin Portal — Students, Teachers, Invitations, Reports, Resources, Video Library, Announcements, Audit Log, Account & Security, Dashboard | Implemented |
| Admin Portal — Profile, Courses, Classes | Implemented in Stage 8 Repair Batch 1 |
| Admin Portal — Attendance, Homework, Fees, Invoices & Receipts, Enquiries | **Pending** (placeholder pages) |
| Admin Portal — Website content management | **Pending** (Stage 9) |
| Deployment and launch | **Pending** (Stages 10–11) |

Stage 7 is complete. Stage 8 has completed its connectivity audit and Repair Batch 1; the remaining Stage 8 sections are listed in §14.2.

---

## 3. Technology stack

| Layer | Technology | Version (installed) |
|---|---|---|
| Framework | Next.js, App Router (`app/`) | 15.5.29 (`^15.5.0`) |
| UI runtime | React / React DOM | 19.3.1 (`^19.1.0`) |
| Language | TypeScript (strict) | 5.9.3 (`^5.7.0`) |
| Styling | Tailwind CSS v4 via `@tailwindcss/postcss` | 4.3.5 (`^4.1.0`) |
| Database | SQLite through Node's built-in `node:sqlite` (`DatabaseSync`) | Node runtime |
| Auth | Custom server-side sessions, scrypt password hashing | Node `crypto` |
| Runtime used for testing | Node.js | 24.21.0 |
| Package manager | npm (lockfile committed) | 11.19.0 |

Notes:

- There is **no ORM**, no external database and no third-party auth provider. All SQL is hand-written and parameterised.
- `node:sqlite` requires **Node.js 22.5 or newer**; this project was developed and tested on Node 24. Use Node 24 LTS (or 22 LTS at minimum).
- There are no runtime dependencies beyond Next.js and React. No test framework or browser automation package is part of the project (the Stage 8 test suites were external scripts; see §17).
- `process.env.NODE_ENV` is the only environment switch in code. Optional integrations are described in §6.

---

## 4. Project structure

```
.
├── app/                         Next.js App Router
│   ├── page.tsx                 Public home page
│   ├── about/ courses/ gallery/ contact/ student-corner/
│   ├── blog/                    Blog index and /blog/[slug]
│   ├── design-preview/          Internal style guide (public route)
│   ├── login/                   Portal chooser
│   ├── invite/[token]/          Invitation acceptance page
│   ├── portal/
│   │   ├── admin/(portal)/      Admin pages (real pages + [section] placeholder)
│   │   ├── teacher/(portal)/    Teacher pages (all real)
│   │   ├── student/(portal)/    Student & Parent pages (all real)
│   │   └── */login/             Three portal sign-in pages
│   └── api/                     Route handlers (see §11)
├── components/
│   ├── admin/                   Admin editors (course, class, library, announcement)
│   ├── portal/                  Portal shell, chrome, tables, report/fee documents
│   ├── home/ site/ blog/ cards/ contact/ preview/ ui/
├── lib/
│   ├── auth.ts                  Sessions, password hashing, role guards
│   ├── db.ts                    SQLite connection + migration runner
│   ├── admin/                   Admin read/write modules
│   ├── portal/                  Portal data, guards, uploads, reports, nav
│   ├── invitations/             Invitation tokens, email, password rules
│   ├── enquiry/                 Public enquiry validation, storage, notify
│   ├── blog.ts site.ts format.ts cn.ts request.ts
├── db/
│   ├── schema.sql               Base schema (idempotent, applied on boot)
│   ├── migrations/              11 additive migrations (see §7.3)
│   ├── seed.mjs                 Demo data seeding (guarded, destructive)
│   ├── backup.mjs backups.mjs restore.mjs
│   └── BACKUP_RESTORE.md        Backup/restore runbook
├── public/images/               Public photography and logos
├── next.config.ts               Security headers
├── postcss.config.mjs
├── tsconfig.json
├── package.json / package-lock.json
├── .env.example                 Documented, empty environment template
└── SRIKEYS-DEVELOPER-HANDOVER.md
```

Source size: approximately 260 files, ~230 TypeScript/TSX files.

**Not included in the archive:** `.env*` (only `.env.example`), `.data/` (database, backups, uploads), `node_modules/`, `.next/`, `screenshots/`, `.git/`, `.freebuff/`, `.cloud-attachments/`, `*.tsbuildinfo`.

---

## 5. Install and run locally

### 5.1 Prerequisites

- Node.js 24 (minimum 22.5, because of `node:sqlite`)
- npm 10+

### 5.2 Steps

```bash
unzip srikeys-source-handoff.zip
cd srikeys-academy

npm ci                 # installs exactly the locked dependency tree

cp .env.example .env.local   # optional; every value is optional (see §6)

npm run db:seed        # creates .data/srikeys.db with demo data
npm run dev            # http://localhost:3000
```

`npm run db:seed` is **destructive**: it deletes and recreates the demo tables. It refuses to run when non-demo accounts exist unless `SRIKEYS_ALLOW_RESEED=1` is set, so it cannot wipe a live academy database by accident. On a fresh clone there is no database, so it simply creates one.

Without seeding, the app still boots: `lib/db.ts` applies `db/schema.sql`, creates an empty database, and all pages render their empty states. There are no accounts until you seed or provision one.

### 5.3 Production-style local run

```bash
npm run build
npm run start          # serves the production build on port 3000
```

`next start` and `next dev` must not share the same `.next` directory at the same time; stop one before building or starting the other.

### 5.4 Useful commands

| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm run start` | Production build and server |
| `npm run db:seed` | Create/reset demo data (guarded) |
| `npm run db:backup` | Consistent `VACUUM INTO` snapshot in `.data/backups/` |
| `npm run db:restore -- --list` | List and validate snapshots |
| `npm run db:restore -- <file> --yes-app-stopped` | Restore a snapshot |

Backup/restore behaviour is documented in `db/BACKUP_RESTORE.md`.

### 5.5 Demo accounts

`db/seed.mjs` creates six clearly labelled demo accounts (two students, one parent, two teachers, one administrator) with one shared development password. The credentials are listed at the top of that file. **They are development fixtures, not production credentials.** Before launch, either do not seed production or replace all demo accounts and their passwords (§14.4).

---

## 6. Environment variables

Only `.env.example` is shipped. All values are optional; the application starts without any of them.

| Variable | Used for | Effect when unset |
|---|---|---|
| `SRIKEYS_DB_PATH` | Alternate SQLite file path | Defaults to `.data/srikeys.db` |
| `SRIKEYS_BACKUP_DIR`, `SRIKEYS_BACKUP_KEEP` | Backup location/retention | `.data/backups`, 10 snapshots |
| `NEXT_PUBLIC_SITE_URL` | Canonical URLs, sitemap, social previews | Falls back to a placeholder origin |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Floating WhatsApp button | Button hidden |
| `RESEND_API_KEY`, `ENQUIRY_*` | Emailing new website enquiries | Enquiry still stored, `email_status = 'not_configured'` |
| `RESEND_API_KEY`, `INVITATION_*` | Emailing account invitations | Copy-link invitations still work |

There is no analytics, payment gateway, storage CDN or external auth configuration.

---

## 7. Database architecture

### 7.1 Engine and connection

- One SQLite file, default `.data/srikeys.db`, opened through `node:sqlite`.
- `lib/db.ts` sets `journal_mode = WAL`, `foreign_keys = ON`, `busy_timeout = 5000`.
- The base schema (`db/schema.sql`) is applied on every process start; it uses `CREATE TABLE IF NOT EXISTS` and is safe to re-run.
- Pending migrations in `db/migrations/` are applied once, in filename order, recorded in `_migrations`.
- Before applying any pending migration, an automatic validated snapshot is written to `.data/backups/` and retention is enforced. If snapshotting or validation fails, the migration does not run.
- All queries use bound parameters. Multi-row writes use `transaction()` (`BEGIN IMMEDIATE`).

### 7.2 Schema at a glance

38 tables, 51 indexes (current database):

**Identity and people:** `users`, `sessions`, `students`, `student_parents`, `teachers`, `teacher_students`
**Teaching:** `courses`, `enrollments`, `class_sessions`, `attendance`, `homework`, `homework_assignments`, `homework_files`, `homework_links`
**Assessment:** `progress_reports`, `report_card_grades`, `report_card_revisions`, `report_review_events`, `report_publication_events`, `feedback`
**Finance:** `fees`, `payments`, `receipts`, `fee_plans`, `fee_adjustments`
**Library and communication:** `resources`, `files`, `announcements`, `announcement_recipients`, `announcement_reads`, `notifications`, `calendar_events`, `achievements`, `enquiries`
**Accounts and audit:** `invitations`, `invitation_events`, `audit_log`, `_migrations`

Key integrity rules:

- `teacher_students` is the authorisation boundary for every teacher query.
- `attendance` has `UNIQUE (session_id, student_id)`.
- `homework_assignments` has `UNIQUE (homework_id, student_id)`.
- `notifications` has a uniqueness constraint that makes notification generation idempotent.
- A partial unique index prevents duplicate active enrolments for the same student and course.
- Invitation tokens are stored only as SHA-256 hashes.

### 7.3 Migration history

Migration `001` was folded into `db/schema.sql`; the numbered history starts at 002.

| File | Purpose |
|---|---|
| `002_portals.sql` | Portal columns (user/student/teacher metadata), `fee_plans`, enrolment teacher/end columns, rebuilt `class_sessions` with richer statuses and meeting links, attendance audit columns, homework state |
| `003_enquiries.sql` | Public website enquiries table (contact details, programme, message, email delivery status) |
| `004_report_cards.sql` | Seven-category report card grades, revision snapshots, assessment metadata |
| `005_calendar_events.sql` | Academy calendar events alongside class sessions |
| `006_notifications.sql` | Per-user notification records with idempotent uniqueness |
| `007_admin_accounts.sql` | Account provisioning fields, homework category, one student per login, announcement recipients, parent audience |
| `008_invitations.sql` | Account invitations and password-reset links (hashed tokens, expiry, revocation, event trail) |
| `009_teacher_workflows.sql` | Teacher issue/observation dates and report review notes (additive, backfilled) |
| `010_report_review_history.sql` | Permanent return/resubmission trail |
| `011_report_publication.sql` | Publisher identity and publish/recall event trail |
| `012_library_stage7.sql` | Admin library fields, announcements rebuilt for new audiences and archived state, audit support |

All migrations are additive or rebuild-with-copy; none delete records. The runner disables foreign keys only for the duration of a migration and re-checks `PRAGMA foreign_key_check` afterwards.

---

## 8. Authentication, sessions and permissions

### 8.1 Sign-in

- Three separate portal sign-in pages (`/portal/admin/login`, `/portal/teacher/login`, `/portal/student/login`) plus a chooser at `/login`, all posting to `POST /api/auth/login`.
- Passwords: scrypt with a random 16-byte salt and 64-byte derived key; stored as `scrypt:<salt>:<hash>`. Compared with `timingSafeEqual`.
- Unknown emails are compared against a dummy hash so response time does not reveal whether an account exists.
- Failed logins are throttled per client key (5 attempts / 10 minutes). **This throttle is in-process memory** and resets on restart; a multi-instance deployment would need a shared store.
- Login refuses deactivated accounts without disclosing the reason.

### 8.2 Sessions

- Random 32-byte token in an `HttpOnly`, `SameSite=Lax` cookie (`secure` in production), 7-day expiry.
- Only the SHA-256 hash of the token is stored in `sessions`.
- Every request re-reads the session and joins `users`, so deactivation or password change takes effect immediately.
- Password change deletes **all** sessions for the account and issues one fresh session.
- Logout deletes the session row and clears cookies.

### 8.3 Roles

| Role | Portal | Scope |
|---|---|---|
| `admin` | Admin | Whole academy |
| `teacher` | Teacher | Only students linked via `teacher_students`; never fees or other teachers' students |
| `student` | Student & Parent | Own record only |
| `parent` | Student & Parent | Only linked children (`student_parents`); the only role that sees fees |

Guard functions in `lib/auth.ts` (`requireAdminPortal`, `requireTeacherPortal`, `requireStudentPortal`) run on the server for every page. Mutations use `requireAdminMutation`, `requireTeacherMutation` or `requireMutationUser`, which also enforce **same-origin** requests. A hidden button is never treated as a permission check.

Additional boundaries:

- File downloads are authorised per file owner/audience in `app/api/portal/files/[id]/route.ts`.
- Teacher queries always filter by the session-derived `teacher_id`.
- Student queries always filter by an authorised `student_id`.
- `userCanAccessStudent` is the shared ownership check.

---

## 9. Admin Portal

Navigation is defined once in `lib/portal/nav.tsx`; all three portals share the shell in `components/portal/PortalShell.tsx` / `PortalChrome.tsx`.

### 9.1 Implemented

| Section | What works |
|---|---|
| Dashboard | Live counts (students, teachers, today's classes, outstanding fees, library, notices, audit), recent enquiries table, needs-attention links |
| Students | List/search, create + invitation, detail with parent linking, teacher assignment, course enrolment, access control, invitations |
| Teachers | List, create + invitation, detail, student assignment, access control |
| Invitations | Issue copy-link or email invitations, status/expiry, revoke/reissue, delivery state |
| Classes | Stage 8 Batch 1: list/filter by teacher, course, status, date; create/edit; conflict checks; cancel/restore; historical lock |
| Reports | Review queue, return with note, publish (explicit confirmation), recall, revision history, publication trail |
| Courses | Stage 8 Batch 1: list/search/filter, create/edit, activate/deactivate, enrolments, teachers, class counts |
| Resources | PDF/link library: create/edit, upload, publish/unpublish/archive, audience targeting |
| Video Library | Same library flow for videos (embed or uploaded file) |
| Announcements | Draft/publish/archive, audiences (all, students, teachers, parents, one student, one course), read tracking |
| Audit Log | Filterable, paginated read-only trail with redaction |
| Account & Security | Password change, session/security information |
| Profile | Stage 8 Batch 1: own name/contact/preferences, password change, account status |

### 9.2 Pending (still placeholders)

`/portal/admin/attendance`, `/homework`, `/fees`, `/invoices`, `/enquiries` render the shared placeholder route (`app/portal/admin/(portal)/[section]/page.tsx`). The placeholder also remains the fallback for any future unknown slug.

`/portal/admin/website` is Stage 9 work.

The dashboard currently links its "Today's classes" and "Outstanding fees" tiles, the "Homework past its due date" and "Invoices overdue" rows, and "Recent enquiries / View all" into those pending pages. Those links are honest but lead to placeholders until the sections are built.

---

## 10. Teacher Portal

All 14 navigation destinations have real implementations:

| Section | What works |
|---|---|
| Dashboard | Today's classes, students, submissions to review, attendance to mark |
| My Students | Assigned students only; student detail with assignments, attendance and observations |
| My Timetable | Upcoming/past/all views, IST times, meeting links, attendance shortcut |
| Calendar | Classes plus academy events for teachers |
| Attendance | Mark/correct attendance for own sessions only |
| Homework | List, create, detail, submissions, review and feedback |
| Homework Submissions | Inbox of submitted work with review actions |
| Video Library | Published videos for the teacher's students |
| Learning Resources | Published resources for the teacher's students |
| Progress Reports | Draft, submit for review, handle returns, view published state |
| Announcements | Teacher-audience notices, read tracking |
| Notifications | Derived feed (submissions, returned reports, homework) |
| Profile | Contact details and preferences |
| Account & Security | Password change and security information |

Teacher access is scoped by `teacher_students` in SQL. Teachers cannot see fees, invoices or other teachers' students.

---

## 11. Student & Parent Portal

One shared portal; the parent role additionally sees finance pages. Students are blocked from fees/invoices with `notFound()`.

| Section | What works |
|---|---|
| Dashboard | Week overview, upcoming classes, homework, notifications panel |
| Classes / My Children | Classes per student (parents see every linked child), joining links for live scheduled classes |
| Calendar | Classes plus academy events |
| Attendance | Full attendance history with status and notes |
| Homework | Assigned work with status, due dates; detail page with submission |
| Video Library | Published videos visible to that student |
| Learning Resources | Published resources visible to that student |
| Progress Reports | Published report cards only, printable |
| Announcements | Audience-filtered notices |
| Fees & Payments | Parent-only: invoices, balances, fee plan |
| Invoices & Receipts | Parent-only: invoice and receipt documents, printable |
| Profile | Contact details, notification preferences, password |
| Notifications | Dashboard panel plus read-tracking API (no separate navigation page) |

Parents with more than one child get a child switcher in the portal header (server-side cookie, validated against `student_parents`).

---

## 12. Public website

| Route | State |
|---|---|
| `/` | Implemented marketing home (hero, about, courses, journey, why, founder, testimonials, gallery, CTA) |
| `/about`, `/courses`, `/gallery`, `/contact`, `/student-corner` | Implemented |
| `/blog`, `/blog/[slug]` | Implemented; articles live in `lib/blog.ts`, drafts labelled |
| `/login`, `/portal/*/login`, `/invite/[token]` | Implemented |
| `/design-preview` | Implemented internal style guide — **publicly reachable**, decide whether to remove or protect before launch |
| `/sitemap.xml`, `/robots.txt` | Implemented |
| Contact form | Posts to `POST /api/enquiry`; stored in SQLite, optional email notification |

Placeholder content is explicitly labelled on the public site (testimonials, gallery images, founder portrait, some achievements). Do not present those as real claims until the academy supplies content.

**Public content is hard-coded in source** (`lib/site.ts`, `lib/blog.ts`, page components). There is no CMS, no content tables and no admin website editor — that is Stage 9.

---

## 13. API routes

All handlers are `POST` unless noted. Every mutation checks the session, the role and the request origin.

### Authentication
| Route | Purpose |
|---|---|
| `POST /api/auth/login` | Portal sign-in |
| `POST /api/auth/logout` | Destroy session |
| `POST /api/auth/select-student` | Parent child switcher cookie (validated ownership) |
| `POST /api/auth/accept-invitation` | Consume an invitation/reset token |

### Public
| Route | Purpose |
|---|---|
| `POST /api/enquiry` | Validated, rate-limited website enquiry |

### Shared portal
| Route | Purpose |
|---|---|
| `POST /api/portal/profile` | Own contact/preferences (admin may also change own name) |
| `POST /api/portal/password` | Change own password (requires current password) |
| `POST /api/portal/files` | Authenticated upload (validated type/size) |
| `GET /api/portal/files/[id]` | Authorised download/stream, range support |
| `POST /api/portal/homework/submit` | Student homework submission |
| `POST /api/portal/notifications/read` | Mark notifications read |
| `POST /api/portal/announcements/read` | Mark announcements read |

### Admin
| Route | Purpose |
|---|---|
| `POST /api/portal/admin/students` | Create student + invitation |
| `POST /api/portal/admin/students/[id]/update` | Edit student, course, teachers |
| `POST /api/portal/admin/students/[id]/parent` | Link/unlink parent |
| `POST /api/portal/admin/students/[id]/access` | Activate/deactivate account |
| `POST /api/portal/admin/teachers` | Create teacher + invitation |
| `POST /api/portal/admin/teachers/[id]/update` | Edit teacher |
| `POST /api/portal/admin/teachers/[id]/students` | Assign students |
| `POST /api/portal/admin/teachers/[id]/access` | Activate/deactivate account |
| `POST /api/portal/admin/invitations/[id]` | Revoke/reissue invitation |
| `POST /api/portal/admin/reports/[id]` | Return, publish, recall a report |
| `POST /api/portal/admin/library` | Save/publish/unpublish/archive videos and resources |
| `POST /api/portal/admin/announcements` | Save/publish/archive announcements |
| `POST /api/portal/admin/courses` | **Stage 8 Batch 1:** save/activate/deactivate course |
| `POST /api/portal/admin/classes` | **Stage 8 Batch 1:** save/cancel/restore class |

### Teacher
| Route | Purpose |
|---|---|
| `POST /api/portal/teacher/attendance` | Mark/correct attendance (own sessions only) |
| `POST /api/portal/teacher/homework` | Create/update homework |
| `POST /api/portal/teacher/submissions/[id]` | Review a submission |
| `POST /api/portal/teacher/observations` | Progress observations |
| `POST /api/portal/teacher/reports` | Create/update/submit report |
| `POST /api/portal/teacher/reports/[id]` | Revise a returned report |

---

## 14. Stages, remaining work and next phases

### 14.1 Completed stages

| Stage | Scope | Evidence in this repository |
|---|---|---|
| 1–4 | Public website: brand system, pages, courses, blog, gallery, contact, SEO | `app/` public routes, `components/home|site|blog|cards|contact`, `lib/blog.ts`, `lib/site.ts` |
| 5 | Student & Parent Portal | `app/portal/student/**`, `lib/portal/student-data.ts` |
| 6 | Teacher Portal and account management | `app/portal/teacher/**`, `lib/portal/teacher-*.ts` |
| 7 | Admin library, announcements, audit, reports | `app/portal/admin/**`, `lib/admin/library.ts`, `announcements.ts`, `audit.ts`, `reports.ts`; migration `012_library_stage7.sql` |

Stage completion above is stated from the project's own stage record and matches the code present. There are no per-stage reports inside the repository beyond `db/BACKUP_RESTORE.md`; the Stage 8 test evidence is described in §17.

### 14.2 Stage 8 — remaining work

The Stage 8 connectivity audit found 9 of 19 Admin navigation items were placeholders. Repair Batch 1 closed three. **Remaining:**

| Section | Backing data that already exists | What is missing |
|---|---|---|
| Attendance | `attendance` rows, teacher marking API, report attendance summaries | Admin monitoring/correction screen and query layer |
| Homework | `homework`, `homework_assignments`, teacher CRUD, overdue counter | Admin academy-wide screen |
| Fees | `fees`, `fee_plans`, `payments`, student fee pages | Admin fee-plan/invoice/payment screens and write APIs |
| Invoices & Receipts | `receipts`, student invoice/receipt views (invoices are derived from `fees`) | Admin issuance/recording screens |
| Enquiries | `enquiries` table, public capture API, dashboard table | Admin list/detail/status workflow and API |

Constraints that applied to Batch 1 and should continue: reuse existing tables and APIs, no new schema unless strictly necessary, no deletion of records, deactivate rather than delete, server-side validation, parameterised SQL, audit every write.

### 14.3 Stage 9 — Public Website Content Management (pending)

Nothing is built yet. Public copy, images, courses, blog posts, testimonials, gallery and announcements are source code. Stage 9 must decide:

- which content becomes editable (courses, blog, gallery, testimonials, founder/about copy, contact details, notice bars);
- whether to add content tables (would require migrations and backups) or a file-based content model;
- image upload/storage and moderation;
- preview/publish workflow and audit trail;
- public caching/ISR implications.

### 14.4 Stage 10 — Deployment preparation (pending)

The application is a long-running Node server with a writable disk, not a static export or edge deployment.

Minimum requirements:

1. **Node 24 runtime** (≥22.5) with `npm ci && npm run build && npm run start`.
2. **Persistent volume** for `.data/` (database, WAL, backups, uploads). Serverless/read-only filesystems are not compatible.
3. **Single writer.** SQLite with WAL is fine for this workload but does not support multiple app instances writing the same file. Scale vertically or migrate the data layer before horizontal scaling.
4. **HTTPS** and correct proxy headers so `secure` cookies and absolute URLs work.
5. **Environment/secrets** configured outside the repository (email provider if used).
6. **Backup schedule** (`npm run db:backup`, off-host copy) and a tested restore drill; `.data/backups` must be treated as confidential (student data).
7. **Reverse proxy/process manager** with restart-on-failure and log retention; request body limits compatible with upload limits (PDF 10 MB, video 50 MB, image 5 MB).
8. **Remove demo data and rotate accounts** (§5.5), disable or remove `/design-preview` if not wanted publicly, and confirm the placeholder public content is replaced.
9. **Smoke test** every route after deploy: public pages, three logins, one action per portal, file download, backup/restore.

Stage 10 also needs a decision on the email provider (enquiries and invitations currently degrade gracefully to "stored, not emailed") and on where uploaded files live long-term.

### 14.5 Stage 11 — Launch (pending)

Domain/DNS, final content sign-off, privacy notice for student data, staff training, monitoring, and a launch-day checklist. Not started.

---

## 15. Important modules

| Module | Responsibility |
|---|---|
| `lib/db.ts` | Connection, schema bootstrapping, migration runner, `all/one/run/transaction` |
| `lib/auth.ts` | Password hashing/verification, sessions, role guards, student ownership |
| `lib/admin/guard.ts` | Admin mutation guard (origin + session + role) |
| `lib/portal/guard.ts`, `teacher-guard.ts` | Shared/teacher mutation guards |
| `lib/admin/accounts.ts` | Admin student/teacher queries, option lists |
| `lib/admin/provisioning.ts` | Account creation, edits, assignments, activation |
| `lib/admin/reports.ts`, `report-*.ts` | Report review, publication, revision snapshots |
| `lib/admin/library.ts` | Library CRUD, uploads, audience rules, status changes |
| `lib/admin/courses.ts`, `classes.ts` | **Stage 8 Batch 1** course and class management, validation, conflicts |
| `lib/admin/profile.ts` | Admin profile read + shared profile validation helpers |
| `lib/portal/overview.ts` | Dashboard aggregates and IST day helpers |
| `lib/portal/student-data.ts`, `teacher-data.ts` | Scoped portal queries |
| `lib/portal/uploads.ts` | Upload validation, safe stored names, MIME sniffing |
| `lib/portal/meeting.ts` | Allow-listed meeting providers, safe links |
| `lib/portal/notifications.ts` | Idempotent notification materialisation |
| `lib/invitations/*` | Hashed tokens, expiry, email delivery, password policy |
| `lib/enquiry/*` | Validation, storage, rate limiting, optional email |
| `lib/portal/nav.tsx` | Single navigation model for all portals |

---

## 16. Known limitations and outstanding issues

### Functional gaps

1. Admin **Attendance, Homework, Fees, Invoices & Receipts, Enquiries** are placeholders (§14.2). Dashboard links currently lead to them.
2. **Website content is not manageable** from the Admin Portal (Stage 9).
3. **Classes are one student per session.** `class_sessions.student_id` is single-valued; group classes need a schema change.
4. **No course deletion** — deactivation only, by design, so history stays valid.
5. **No recurring class series**; `series_id` exists but is unused. No bulk reschedule.
6. **Historical class lock** is based on "already started" or "has attendance". A started class with no attendance is still locked.
7. **Admin email address is read-only**; changing it needs office intervention.
8. Student/parent portal has **no standalone Notifications page**; notifications appear on the dashboard and the header bell counts unread announcements.
9. Admin profile/contact fields are limited to name, phone and notification preferences.

### Operational and security notes

10. **No Content-Security-Policy** yet. Other security headers are set in `next.config.ts`. A nonce-based CSP needs its own review with Next's inline bootstrap scripts.
11. **Rate limiting is in-process memory** (login, enquiries, invitations). It resets on restart and is not shared between instances.
12. In **development only**, Next's RSC payload can serialise the session cookie value into HTML. This was tested and does **not** occur in a production build. Do not run development builds on the public internet.
13. **SQLite single writer** — no horizontal scaling without changing the data layer.
14. **No automated test suite is committed.** Stage 8 tests were external scripts; adding a committed suite is strongly recommended.
15. **Audit log is sparse** in the existing dataset (it records new writes only; historical actions predate it).
16. **`public/` contains no user uploads**; uploads live under `.data/uploads` and are served through authenticated routes. The current dataset has no uploaded files (`files = 0`); seeded library items use URLs.
17. **Enquiries table is empty** in the existing dataset, so the dashboard enquiry panel shows its empty state.
18. Public placeholder content (testimonials, gallery, founder portrait, achievements) is labelled as placeholder and must be replaced before launch.
19. **`/design-preview` is publicly reachable.** Decide whether to keep, protect or remove it.
20. Demo accounts and their shared password are development fixtures and must not survive into production.

---

## 17. Verification evidence for the current state

The last verification run before this handover (Stage 8 Batch 1) reported:

- `npx tsc --noEmit`: clean
- `npm run build`: success
- Batch 1 feature/security suite: **115/115**
- Earlier portal QA suite: **144/144**
- Earlier workflow suite: **45/46** — the single failure was a stale test fixture (a report had already been published in the real database before the run), not a code defect
- Backup/restore suite: **31/31**
- Isolated database: `integrity_check = ok`, zero foreign-key violations
- Real database: unchanged record counts, `integrity_check = ok`, zero foreign-key violations

These suites are **not** in the repository. Re-creating them as a committed regression suite is a recommended first task for the incoming developer.

---

## 18. Suggested first tasks for the incoming developer

1. Read `lib/auth.ts`, `lib/db.ts` and `app/portal/admin/(portal)/[section]/page.tsx` — they explain the permission model and where the remaining placeholders live.
2. Get the project running locally with seeded demo data and confirm the three portal logins.
3. Add a committed test suite (the existing external scripts can be adapted).
4. Complete the five remaining Stage 8 admin sections.
5. Decide the Stage 9 content model before writing code.
6. Resolve the limitations in §16 that affect launch (CSP, rate limiting, backup schedule, demo data, `/design-preview`).

---

## 19. Handover package contents

`srikeys-source-handoff.zip` contains:

- `app/`, `components/`, `lib/`, `db/` (schema, migrations, seed, backup/restore scripts and runbook), `public/` assets
- `package.json`, `package-lock.json`, `next.config.ts`, `postcss.config.mjs`, `tsconfig.json`, `next-env.d.ts`
- `.env.example` (empty template), `.gitignore`
- this handover document

Excluded, deliberately:

- `.env`, `.env.local` and any filled environment file (none is present in the project)
- `.data/` — the SQLite database, WAL files, backups and private uploads
- `node_modules/`, `.next/`, build caches and `*.tsbuildinfo`
- `screenshots/` (portal screenshots can show student data)
- `.git/`, `.freebuff/`, `.cloud-attachments/`
- any password, token, API key or student record

The archive was checked after creation for the excluded paths and for credential patterns before being handed over.
