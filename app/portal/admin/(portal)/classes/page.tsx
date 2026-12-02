import type { Metadata } from "next";
import Link from "next/link";
import { requireAdminPortal } from "@/lib/auth";
import {
  classFormOptions,
  listAdminSessions,
  sessionCounts,
  SESSION_STATUSES,
  type AdminSessionRow,
} from "@/lib/admin/classes";
import { adminErrorMessage } from "@/lib/admin/messages";
import {
  Alert,
  DataTable,
  EmptyState,
  PageHeader,
  Panel,
  StatTile,
  type Column,
} from "@/components/portal/Primitives";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { formatDate, formatTime } from "@/lib/format";

export const metadata: Metadata = {
  title: "Classes · Admin Portal",
  robots: { index: false, follow: false },
};

const statusTone = {
  scheduled: "leaf",
  completed: "outline",
  cancelled: "orange",
  rescheduled: "peach",
  missed: "orange",
} as const;

const typeLabel: Record<string, string> = {
  regular: "Regular",
  extra: "Extra",
  reschedule: "Rescheduled",
  trial: "Trial",
};

export default async function AdminClassesPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    teacher?: string;
    course?: string;
    status?: string;
    from?: string;
    to?: string;
    error?: string;
    created?: string;
    saved?: string;
  }>;
}) {
  await requireAdminPortal();
  const params = await searchParams;
  const search = (params.q ?? "").trim();
  const teacherId = (params.teacher ?? "").trim();
  const courseId = (params.course ?? "").trim();
  const status = (params.status ?? "").trim();
  const from = (params.from ?? "").trim();
  const to = (params.to ?? "").trim();

  const options = classFormOptions();
  const sessions = listAdminSessions({
    q: search || undefined,
    teacherId: teacherId || undefined,
    courseId: courseId || undefined,
    status: status || undefined,
    from: from || undefined,
    to: to || undefined,
  });
  const counts = sessionCounts();
  const filtered = Boolean(search || teacherId || courseId || status || from || to);

  const columns: Column<AdminSessionRow>[] = [
    {
      key: "when",
      header: "When",
      cell: (row) => (
        <span className="font-medium text-ink">
          {formatDate(row.startsAt)}
          <span className="block text-[0.75rem] font-normal text-ink-muted">
            {formatTime(row.startsAt)}–{formatTime(row.endsAt)} · {row.location}
          </span>
        </span>
      ),
    },
    {
      key: "course",
      header: "Course",
      cell: (row) => (
        <span>
          <span className="block font-medium text-ink">{row.courseTitle}</span>
          <span className="text-[0.75rem] text-ink-muted">
            {typeLabel[row.sessionType] ?? row.sessionType}
            {row.topic ? ` · ${row.topic}` : ""}
          </span>
        </span>
      ),
    },
    {
      key: "student",
      header: "Student",
      cell: (row) => (
        <Link
          href={`/portal/admin/students/${row.studentId}`}
          className="font-medium text-ink underline decoration-transparent underline-offset-4 transition-colors hover:decoration-brand"
        >
          {row.studentName}
        </Link>
      ),
    },
    { key: "teacher", header: "Teacher", secondary: true, cell: (row) => row.teacherName },
    {
      key: "attendance",
      header: "Attendance",
      align: "right",
      cell: (row) =>
        row.attendanceCount > 0 ? (
          <Badge tone="leaf">Marked</Badge>
        ) : (
          <span className="text-[0.75rem] text-ink-muted">Not marked</span>
        ),
    },
    {
      key: "status",
      header: "Status",
      align: "right",
      cell: (row) => (
        <Badge tone={statusTone[row.status as keyof typeof statusTone] ?? "outline"}>
          {row.status}
        </Badge>
      ),
    },
    {
      key: "open",
      header: "",
      align: "right",
      cell: (row) => (
        <Link
          href={`/portal/admin/classes/${row.id}`}
          className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
        >
          Manage
        </Link>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Teaching"
        title="Classes"
        description="Every scheduled lesson, the teacher taking it and the student attending. Changes appear immediately in the teacher timetable and the student portal."
        actions={<ButtonLink href="/portal/admin/classes/new">Add class</ButtonLink>}
      />

      {params.created === "1" && (
        <div className="mt-5">
          <Alert tone="success" title="Class created">
            It is on the teacher&apos;s timetable and in the student&apos;s class list.
          </Alert>
        </div>
      )}
      {params.saved === "1" && (
        <div className="mt-5">
          <Alert tone="success" title="Class updated">
            Your changes are saved.
          </Alert>
        </div>
      )}
      {params.error && (
        <div className="mt-5">
          <Alert tone="error" title="Action not completed">
            {adminErrorMessage(params.error)}
          </Alert>
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Classes recorded" value={counts.total} icon="timetable" hint="All sessions, all time" />
        <StatTile label="Scheduled ahead" value={counts.upcoming} tone="leaf" hint="Starting later today or after" />
        <StatTile label="Completed" value={counts.completed} hint="Attendance may be marked" />
        <StatTile label="Cancelled" value={counts.cancelled} tone="cream" hint="Kept for the record" />
      </div>

      <form
        method="get"
        role="search"
        className="mt-5 grid gap-3 rounded-card border border-line bg-white p-4 sm:grid-cols-2 xl:grid-cols-6"
      >
        <label className="xl:col-span-2">
          <span className="text-[0.75rem] font-semibold uppercase tracking-[0.08em] text-ink-muted">
            Search
          </span>
          <input
            type="search"
            name="q"
            defaultValue={search}
            placeholder="Student, teacher, course or topic"
            className="mt-1 block w-full rounded-xl border border-line bg-white px-3 py-2 text-[0.875rem] text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
        </label>
        <label>
          <span className="text-[0.75rem] font-semibold uppercase tracking-[0.08em] text-ink-muted">
            Teacher
          </span>
          <select
            name="teacher"
            defaultValue={teacherId}
            className="mt-1 block w-full rounded-xl border border-line bg-white px-3 py-2 text-[0.875rem] text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          >
            <option value="">All teachers</option>
            {options.teachers.map((teacher) => (
              <option key={teacher.id} value={teacher.id}>
                {teacher.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="text-[0.75rem] font-semibold uppercase tracking-[0.08em] text-ink-muted">
            Course
          </span>
          <select
            name="course"
            defaultValue={courseId}
            className="mt-1 block w-full rounded-xl border border-line bg-white px-3 py-2 text-[0.875rem] text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          >
            <option value="">All courses</option>
            {options.courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="text-[0.75rem] font-semibold uppercase tracking-[0.08em] text-ink-muted">
            Status
          </span>
          <select
            name="status"
            defaultValue={status}
            className="mt-1 block w-full rounded-xl border border-line bg-white px-3 py-2 text-[0.875rem] text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          >
            <option value="">All states</option>
            {SESSION_STATUSES.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-2 xl:col-span-2">
          <label>
            <span className="text-[0.75rem] font-semibold uppercase tracking-[0.08em] text-ink-muted">
              From
            </span>
            <input
              type="date"
              name="from"
              defaultValue={from}
              className="mt-1 block w-full rounded-xl border border-line bg-white px-3 py-2 text-[0.875rem] text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
            />
          </label>
          <label>
            <span className="text-[0.75rem] font-semibold uppercase tracking-[0.08em] text-ink-muted">
              To
            </span>
            <input
              type="date"
              name="to"
              defaultValue={to}
              className="mt-1 block w-full rounded-xl border border-line bg-white px-3 py-2 text-[0.875rem] text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
            />
          </label>
        </div>
        <div className="flex items-end gap-2 xl:col-span-2">
          <button
            type="submit"
            className="rounded-pill bg-brand px-4 py-2 text-[0.875rem] font-semibold text-white hover:bg-brand-deep"
          >
            Filter
          </button>
          {filtered && (
            <Link
              href="/portal/admin/classes"
              className="rounded-pill border border-line px-4 py-2 text-[0.875rem] font-semibold text-ink hover:border-brand"
            >
              Clear
            </Link>
          )}
        </div>
      </form>

      <div className="mt-5">
        <Panel
          title={`${sessions.length} class${sessions.length === 1 ? "" : "es"}`}
          description="Newest first. A class with attendance marked can no longer be moved."
        >
          <DataTable
            caption="Class sessions"
            columns={columns}
            rows={sessions}
            getRowKey={(row) => row.id}
            empty={
              <EmptyState
                icon="timetable"
                title={filtered ? "No classes match" : "No classes yet"}
                description={
                  filtered
                    ? "Try a different teacher, course or date range."
                    : "Schedule the first class for a student."
                }
                action={<ButtonLink href="/portal/admin/classes/new">Add class</ButtonLink>}
              />
            }
          />
        </Panel>
      </div>
    </>
  );
}
