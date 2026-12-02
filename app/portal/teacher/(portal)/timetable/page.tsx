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
import { Badge } from "@/components/ui/Badge";
import { formatDate, formatDay, formatTime } from "@/lib/format";
import { validateMeetingUrl } from "@/lib/portal/meeting";
import { istDayRange } from "@/lib/portal/overview";
import { teacherSessions, type TeacherSession } from "@/lib/portal/teacher-data";

export const metadata: Metadata = {
  title: "My Timetable · Teacher Portal",
  robots: { index: false, follow: false },
};

const DAY = 24 * 60 * 60 * 1000;

const statusTone = {
  scheduled: "leaf",
  completed: "outline",
  cancelled: "orange",
  rescheduled: "peach",
  missed: "orange",
} as const;

export default async function TeacherTimetablePage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const { teacher } = await requireTeacherPortal();
  const { view } = await searchParams;
  const mode = view === "past" || view === "all" ? view : "upcoming";

  const now = Date.now();
  const { start, end } = istDayRange();
  const today = teacherSessions(teacher.id, { from: start, to: end, limit: 30 });
  const upcoming = teacherSessions(teacher.id, {
    from: new Date(now).toISOString(),
    to: new Date(now + 30 * DAY).toISOString(),
    limit: 100,
  });
  const past = teacherSessions(teacher.id, {
    from: new Date(now - 30 * DAY).toISOString(),
    to: new Date(now).toISOString(),
    limit: 100,
    order: "desc",
  });
  const weekCount = teacherSessions(teacher.id, {
    from: new Date(now).toISOString(),
    to: new Date(now + 7 * DAY).toISOString(),
    limit: 100,
  }).length;

  const rows = mode === "past" ? past : mode === "all" ? [...upcoming, ...past] : upcoming;

  const columns: Column<TeacherSession>[] = [
    {
      key: "when",
      header: "When",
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
      key: "type",
      header: "Type",
      secondary: true,
      cell: (row) => row.sessionType,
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
  ];

  return (
    <>
      <PageHeader
        eyebrow="Teaching"
        title="My timetable"
        description="Your teaching schedule. Times are shown in academy time (IST); the academy office sets the schedule."
      />

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Today"
          value={today.length}
          hint="Classes scheduled today"
          icon="timetable"
          tone="peach"
        />
        <StatTile
          label="Next 7 days"
          value={weekCount}
          hint="Upcoming classes"
          icon="calendar"
        />
        <StatTile
          label="Next 30 days"
          value={upcoming.length}
          hint="Scheduled ahead"
          icon="calendar"
        />
        <StatTile
          label="Last 30 days"
          value={past.length}
          hint="Classes held"
          icon="attendance"
          tone="cream"
        />
      </div>

      <div className="mt-5">
        <Panel
          title="Schedule"
          description="Class joining links are shown only where the academy has set a secure meeting URL."
          action={
            <div className="flex flex-wrap gap-1.5">
              {[
                { key: "upcoming", label: "Upcoming" },
                { key: "past", label: "Past" },
                { key: "all", label: "All" },
              ].map((tab) => (
                <Link
                  key={tab.key}
                  href={`/portal/teacher/timetable${tab.key === "upcoming" ? "" : `?view=${tab.key}`}`}
                  className={`rounded-pill px-3 py-1.5 text-[0.75rem] font-semibold transition-colors ${
                    mode === tab.key
                      ? "bg-brand/15 text-brand-deep"
                      : "text-ink-muted hover:bg-cream hover:text-ink"
                  }`}
                >
                  {tab.label}
                </Link>
              ))}
            </div>
          }
        >
          <DataTable
            caption="Your class schedule"
            columns={columns}
            rows={rows}
            getRowKey={(row) => row.id}
            empty={
              <EmptyState
                icon="timetable"
                title="Nothing scheduled"
                description="Classes appear here once the academy adds them to your timetable."
              />
            }
          />
        </Panel>
      </div>

      {today.length > 0 && (
        <div className="mt-5">
          <Panel title={`Today · ${formatDay(new Date().toISOString())}`}>
            <ul className="divide-y divide-line">
              {today.map((row) => {
                const meeting = row.meetingUrl
                  ? validateMeetingUrl(row.meetingUrl)
                  : null;
                return (
                  <li
                    key={row.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                  >
                    <div>
                      <p className="text-[0.875rem] font-semibold text-ink">
                        {formatTime(row.startsAt)} · {row.studentName}
                      </p>
                      <p className="text-[0.75rem] text-ink-muted">
                        {row.courseTitle}
                        {row.topic ? ` · ${row.topic}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {meeting?.ok && (
                        <a
                          href={meeting.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
                        >
                          Join {meeting.provider}
                        </a>
                      )}
                      <Link
                        href={`/portal/teacher/attendance?session=${row.id}`}
                        className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
                      >
                        Attendance
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Panel>
        </div>
      )}

      <div className="mt-5">
        <Alert tone="info" title="Schedule changes">
          Only the academy office can create, move or cancel a class. If a class
          looks wrong, contact the office rather than marking attendance for it.
        </Alert>
      </div>
    </>
  );
}
