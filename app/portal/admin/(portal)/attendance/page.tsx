import type { Metadata } from "next";
import Link from "next/link";
import { requireAdminPortal } from "@/lib/auth";
import {
  ATTENDANCE_STATUSES,
  adminAttendanceCounts,
  attendanceFilterOptions,
  listAdminAttendance,
  type AdminAttendanceRow,
} from "@/lib/admin/attendance";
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
import { AttendanceBadge } from "@/components/portal/TeacherBadges";
import { formatDate, formatDateTime, formatTime } from "@/lib/format";

export const metadata: Metadata = {
  title: "Attendance · Admin Portal",
  robots: { index: false, follow: false },
};

const statusLabels: Record<string, string> = {
  present: "Present",
  late: "Late",
  absent: "Absent",
  excused: "Excused",
  pending: "Not marked",
};

export default async function AdminAttendancePage({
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

  const options = attendanceFilterOptions();
  const rows = listAdminAttendance({
    q: search || undefined,
    teacherId: teacherId || undefined,
    courseId: courseId || undefined,
    status: status || undefined,
    from: from || undefined,
    to: to || undefined,
  });
  const counts = adminAttendanceCounts();
  const filtered = Boolean(search || teacherId || courseId || status || from || to);

  const columns: Column<AdminAttendanceRow>[] = [
    {
      key: "when",
      header: "Class",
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
    {
      key: "course",
      header: "Course",
      cell: (row) => (
        <span>
          <span className="block text-ink">{row.courseTitle}</span>
          <span className="text-[0.75rem] text-ink-muted">{row.teacherName}</span>
        </span>
      ),
    },
    {
      key: "status",
      header: "Attendance",
      cell: (row) => <AttendanceBadge status={row.attendanceStatus} />,
    },
    {
      key: "marked",
      header: "Last changed",
      secondary: true,
      cell: (row) =>
        row.markedAt
          ? `${formatDateTime(row.markedAt)}${row.markedBy ? ` · ${row.markedBy}` : ""}`
          : "—",
    },
    {
      key: "open",
      header: "",
      align: "right",
      cell: (row) => (
        <Link
          href={`/portal/admin/attendance/${row.sessionId}`}
          className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
        >
          {row.attendanceId ? "Correct" : "Review"}
        </Link>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Teaching"
        title="Attendance"
        description="Attendance across the whole academy, class by class. Teachers mark their own classes; an admin correction is recorded in the audit log and appears immediately in the student and parent history."
      />

      {params.saved === "marked" && (
        <div className="mt-5">
          <Alert tone="success" title="Attendance marked">
            The record is saved and now appears in the student&apos;s and
            parent&apos;s attendance history.
          </Alert>
        </div>
      )}
      {params.saved === "corrected" && (
        <div className="mt-5">
          <Alert tone="success" title="Attendance corrected">
            The change was recorded against your account. The previous mark is
            kept in the audit log.
          </Alert>
        </div>
      )}
      {params.error && (
        <div className="mt-5">
          <Alert tone="error" title="Attendance not saved">
            {adminErrorMessage(params.error)}
          </Alert>
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Records marked"
          value={counts.marked}
          hint="All classes, all time"
          icon="attendance"
          tone="peach"
        />
        <StatTile
          label="Waiting to be marked"
          value={counts.pending}
          hint="Past classes with no record"
          icon="calendar"
          tone={counts.pending > 0 ? "cream" : "white"}
          href="/portal/admin/attendance?status=pending"
        />
        <StatTile
          label="Attendance rate"
          value={counts.rate === null ? "—" : `${counts.rate}%`}
          hint={`${counts.attended} present or late`}
          icon="users"
        />
        <StatTile
          label="Absences"
          value={counts.absent}
          hint="Marked absent across the academy"
          icon="users"
        />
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
            Attendance
          </span>
          <select
            name="status"
            defaultValue={status}
            className="mt-1 block w-full rounded-xl border border-line bg-white px-3 py-2 text-[0.875rem] text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          >
            <option value="">Any state</option>
            <option value="pending">{statusLabels.pending}</option>
            {ATTENDANCE_STATUSES.map((value) => (
              <option key={value} value={value}>
                {statusLabels[value]}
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
              href="/portal/admin/attendance"
              className="rounded-pill border border-line px-4 py-2 text-[0.875rem] font-semibold text-ink hover:border-brand"
            >
              Clear
            </Link>
          )}
        </div>
      </form>

      <div className="mt-5">
        <Panel
          title={`${rows.length} class${rows.length === 1 ? "" : "es"}`}
          description="Newest first. One record per class and student, the same row the teacher marks."
        >
          <DataTable
            caption="Attendance across the academy"
            columns={columns}
            rows={rows}
            getRowKey={(row) => row.sessionId}
            empty={
              <EmptyState
                icon="attendance"
                title={filtered ? "No classes match" : "No classes yet"}
                description={
                  filtered
                    ? "Try a different student, teacher, course or date range."
                    : "Attendance appears here once classes are scheduled."
                }
              />
            }
          />
        </Panel>
      </div>
    </>
  );
}
