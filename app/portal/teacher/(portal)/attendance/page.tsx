import type { Metadata } from "next";
import Link from "next/link";
import { requireTeacherPortal } from "@/lib/auth";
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
import { buttonClass } from "@/components/ui/Button";
import { formatDate, formatDateTime, formatTime } from "@/lib/format";
import {
  teacherSession,
  teacherSessions,
  type TeacherSession,
} from "@/lib/portal/teacher-data";
import { teacherErrorMessage } from "@/lib/portal/teacher-messages";

export const metadata: Metadata = {
  title: "Attendance · Teacher Portal",
  robots: { index: false, follow: false },
};

const DAY = 24 * 60 * 60 * 1000;

const filters = [
  { key: "pending", label: "To mark" },
  { key: "marked", label: "Marked" },
  { key: "all", label: "All classes" },
];

const statusOptions = [
  { value: "present", label: "Present", hint: "Attended the full class" },
  { value: "late", label: "Late", hint: "Joined after the start time" },
  { value: "absent", label: "Absent", hint: "Did not attend" },
  { value: "excused", label: "Excused", hint: "Absence agreed in advance" },
];

export default async function TeacherAttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ session?: string; filter?: string; saved?: string; error?: string }>;
}) {
  const { teacher, students } = await requireTeacherPortal();
  const { session: sessionParam, filter, saved, error } = await searchParams;

  const now = Date.now();
  const sessions = teacherSessions(teacher.id, {
    from: new Date(now - 90 * DAY).toISOString(),
    to: new Date(now + 30 * DAY).toISOString(),
    limit: 200,
    order: "desc",
  });

  const pending = sessions.filter(
    (row) => !row.attendanceId && new Date(row.endsAt).getTime() <= now,
  );
  const marked = sessions.filter((row) => row.attendanceId);
  const active = filter === "marked" ? marked : filter === "all" ? sessions : pending;

  const selected = sessionParam ? teacherSession(teacher.id, sessionParam) : undefined;

  const attended = marked.filter(
    (row) => row.attendanceStatus === "present" || row.attendanceStatus === "late",
  ).length;
  const rate = marked.length === 0 ? null : Math.round((attended / marked.length) * 100);

  const columns: Column<TeacherSession>[] = [
    {
      key: "class",
      header: "Class",
      cell: (row) => (
        <span className="font-medium text-ink">
          {formatDate(row.startsAt)}
          <span className="block text-[0.75rem] font-normal text-ink-muted">
            {formatTime(row.startsAt)}–{formatTime(row.endsAt)}
          </span>
        </span>
      ),
    },
    {
      key: "student",
      header: "Student",
      cell: (row) => (
        <Link
          href={`/portal/teacher/students/${row.studentId}`}
          className="font-medium text-ink underline decoration-line underline-offset-4 hover:decoration-brand"
        >
          {row.studentName}
        </Link>
      ),
    },
    { key: "course", header: "Course", cell: (row) => row.courseTitle },
    {
      key: "topic",
      header: "Topic",
      secondary: true,
      cell: (row) => row.topic ?? "—",
    },
    {
      key: "status",
      header: "Attendance",
      cell: (row) => <AttendanceBadge status={row.attendanceStatus} />,
    },
    {
      key: "marked",
      header: "Marked",
      secondary: true,
      cell: (row) =>
        row.attendanceMarkedAt ? formatDateTime(row.attendanceMarkedAt) : "—",
    },
    {
      key: "action",
      header: "",
      align: "right",
      cell: (row) => {
        const isFuture = new Date(row.startsAt).getTime() > now;
        if (isFuture) {
          return <span className="text-[0.75rem] text-ink-muted">Not started</span>;
        }
        return (
          <Link
            href={`/portal/teacher/attendance?session=${row.id}&filter=${filter ?? "pending"}`}
            className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
          >
            {row.attendanceId ? "Correct" : "Mark"}
          </Link>
        );
      },
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Teaching"
        title="Attendance"
        description="Every class on your timetable can be marked once. Corrections are recorded with your name and the time, and are visible to the academy."
      />

      {saved === "marked" && (
        <div className="mt-5">
          <Alert tone="success" title="Attendance marked">
            The record is saved and now appears in the student&apos;s and
            parent&apos;s attendance history.
          </Alert>
        </div>
      )}
      {saved === "corrected" && (
        <div className="mt-5">
          <Alert tone="success" title="Attendance corrected">
            The change was recorded against your account. The original mark is
            kept in the academy audit log.
          </Alert>
        </div>
      )}
      {error && (
        <div className="mt-5">
          <Alert tone="error" title="Attendance not saved">
            {teacherErrorMessage(error)}
          </Alert>
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="To mark"
          value={pending.length}
          hint="Past classes without a record"
          icon="attendance"
          tone={pending.length > 0 ? "cream" : "white"}
        />
        <StatTile
          label="Marked"
          value={marked.length}
          hint="Last 90 days"
          icon="attendance"
        />
        <StatTile
          label="Attendance rate"
          value={rate === null ? "—" : `${rate}%`}
          hint={`${attended} of ${marked.length} attended`}
          icon="users"
          tone="peach"
        />
        <StatTile
          label="Assigned students"
          value={students.length}
          hint="Students you teach"
          icon="users"
        />
      </div>

      {selected && (
        <div className="mt-5">
          <Panel
            title={selected.attendanceId ? "Correct attendance" : "Mark attendance"}
            description={`${selected.studentName} · ${selected.courseTitle} · ${formatDate(
              selected.startsAt,
            )} ${formatTime(selected.startsAt)}`}
            action={<AttendanceBadge status={selected.attendanceStatus} />}
          >
            <form
              action="/api/portal/teacher/attendance"
              method="post"
              className="space-y-5 px-5 py-5"
            >
              <input type="hidden" name="session_id" value={selected.id} />
              <input
                type="hidden"
                name="return_to"
                value={`/portal/teacher/attendance?session=${selected.id}&filter=${filter ?? "pending"}`}
              />

              <fieldset>
                <legend className="text-[0.8125rem] font-semibold text-ink">
                  Status
                </legend>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {statusOptions.map((option) => (
                    <label
                      key={option.value}
                      className="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-white px-3 py-2.5 text-[0.875rem] transition-colors hover:border-brand/50"
                    >
                      <input
                        type="radio"
                        name="status"
                        value={option.value}
                        defaultChecked={
                          (selected.attendanceStatus ?? "present") === option.value
                        }
                        className="mt-0.5 h-4 w-4 accent-brand"
                      />
                      <span>
                        <span className="font-medium text-ink">{option.label}</span>
                        <span className="block text-[0.75rem] text-ink-muted">
                          {option.hint}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <label className="block">
                <span className="text-[0.8125rem] font-semibold text-ink">
                  Note for the record (optional)
                </span>
                <textarea
                  name="note"
                  rows={2}
                  maxLength={500}
                  defaultValue={selected.attendanceNote ?? ""}
                  placeholder="For example: joined eight minutes late."
                  className="mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2 text-[0.875rem] text-ink shadow-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                />
                <span className="mt-1 block text-[0.75rem] text-ink-muted">
                  Visible to the student and their linked parent.
                </span>
              </label>

              {selected.attendanceMarkedAt && (
                <p className="rounded-xl bg-cream/70 px-3 py-2 text-[0.75rem] text-ink-muted">
                  First marked {formatDateTime(selected.attendanceMarkedAt)}
                  {selected.attendanceMarkedBy
                    ? ` by ${selected.attendanceMarkedBy}`
                    : ""}
                  .
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
                <button type="submit" className={buttonClass("primary", "md")}>
                  {selected.attendanceId ? "Save correction" : "Save attendance"}
                </button>
                <Link
                  href={`/portal/teacher/attendance?filter=${filter ?? "pending"}`}
                  className={buttonClass("ghost", "md")}
                >
                  Cancel
                </Link>
              </div>
            </form>
          </Panel>
        </div>
      )}

      <div className="mt-5">
        <Panel
          title="Class register"
          description="Only classes on your timetable, for your assigned students."
          action={
            <div className="flex flex-wrap gap-1.5">
              {filters.map((entry) => {
                const count =
                  entry.key === "pending"
                    ? pending.length
                    : entry.key === "marked"
                      ? marked.length
                      : sessions.length;
                const activeFilter =
                  (filter ?? "pending") === entry.key;
                return (
                  <Link
                    key={entry.key}
                    href={`/portal/teacher/attendance?filter=${entry.key}`}
                    className={`rounded-pill px-3 py-1.5 text-[0.75rem] font-semibold transition-colors ${
                      activeFilter
                        ? "bg-brand/15 text-brand-deep"
                        : "text-ink-muted hover:bg-cream hover:text-ink"
                    }`}
                  >
                    {entry.label} ({count})
                  </Link>
                );
              })}
            </div>
          }
        >
          <DataTable
            caption="Classes and their attendance state"
            columns={columns}
            rows={active}
            getRowKey={(row) => row.id}
            empty={
              <EmptyState
                icon="attendance"
                title={
                  (filter ?? "pending") === "pending"
                    ? "Nothing waiting to be marked"
                    : "No classes in this view"
                }
                description="Attendance becomes available once a scheduled class has started. Cancelled classes are never marked."
              />
            }
          />
        </Panel>
      </div>
    </>
  );
}
