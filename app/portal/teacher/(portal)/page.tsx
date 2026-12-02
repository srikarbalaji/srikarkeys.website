import type { Metadata } from "next";
import Link from "next/link";
import { requireTeacherPortal } from "@/lib/auth";
import {
  DataTable,
  EmptyState,
  PageHeader,
  Panel,
  StatTile,
  type Column,
} from "@/components/portal/Primitives";
import { Badge } from "@/components/ui/Badge";
import { buttonClass } from "@/components/ui/Button";
import { formatTime } from "@/lib/format";
import { validateMeetingUrl } from "@/lib/portal/meeting";
import {
  announcementsFor,
  teacherDaySessions,
  teacherStats,
  type PortalClass,
} from "@/lib/portal/overview";

export const metadata: Metadata = {
  title: "Dashboard · Teacher Portal",
  robots: { index: false, follow: false },
};

const statusTone = {
  scheduled: "leaf",
  completed: "outline",
  cancelled: "orange",
  rescheduled: "peach",
  missed: "orange",
} as const;

export default async function TeacherPortalPage() {
  const { user, teacher } = await requireTeacherPortal();
  const firstName = user.fullName.split(" ")[0];
  const stats = teacherStats(teacher.id);
  const today = teacherDaySessions(teacher.id);
  const announcements = announcementsFor("teacher", 2, user.id);

  const columns: Column<PortalClass>[] = [
    {
      key: "time",
      header: "Time",
      cell: (row) => (
        <span className="font-medium text-ink">
          {formatTime(row.startsAt)}–{formatTime(row.endsAt)}
        </span>
      ),
    },
    {
      key: "student",
      header: "Student",
      cell: (row) => <span className="text-ink">{row.studentName}</span>,
    },
    {
      key: "course",
      header: "Course",
      cell: (row) => row.courseTitle,
    },
    {
      key: "topic",
      header: "Topic",
      secondary: true,
      cell: (row) => row.topic ?? "—",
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
      key: "join",
      header: "Class link",
      align: "right",
      cell: (row) => {
        const meeting = row.meetingUrl ? validateMeetingUrl(row.meetingUrl) : null;
        if (!meeting?.ok) {
          return <span className="text-[0.8125rem] text-ink-muted">—</span>;
        }
        return (
          <a
            href={meeting.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
          >
            {meeting.provider}
          </a>
        );
      },
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Teacher overview"
        title={`Hello, ${firstName}.`}
        description={`${teacher.title ?? "Teacher"}${teacher.instruments ? ` · ${teacher.instruments}` : ""}`}
        actions={<Badge tone="leaf">Session active</Badge>}
      />

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Assigned students"
          value={stats.students}
          hint="Students you teach"
          icon="users"
          tone="peach"
          href="/portal/teacher/students"
        />
        <StatTile
          label="Today's classes"
          value={stats.today}
          hint="Scheduled for today"
          icon="timetable"
          href="/portal/teacher/timetable"
        />
        <StatTile
          label="Attendance to mark"
          value={stats.attendanceToMark}
          hint="Past classes without a record"
          icon="attendance"
          tone={stats.attendanceToMark > 0 ? "cream" : "white"}
          href="/portal/teacher/attendance"
        />
        <StatTile
          label="Homework to review"
          value={stats.homeworkToReview}
          hint="Student submissions waiting"
          icon="homework"
          tone={stats.homeworkToReview > 0 ? "cream" : "white"}
          href="/portal/teacher/homework-submissions"
        />
      </div>

      <div className="mt-5">
        <Panel
          title="Today's schedule"
          description="Times shown in academy time (IST)."
          action={
            <Link href="/portal/teacher/timetable" className={buttonClass("secondary", "sm")}>
              Full timetable
            </Link>
          }
        >
          <DataTable
            caption="Classes scheduled for today"
            columns={columns}
            rows={today}
            getRowKey={(row) => row.id}
            empty={
              <EmptyState
                icon="calendar"
                title="No classes today"
                description="Your next teaching day appears here once the academy schedules classes."
              />
            }
          />
        </Panel>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <Panel title="Needs attention">
            <ul className="divide-y divide-line text-[0.875rem]">
              {[
                {
                  label: "Attendance to mark",
                  value: stats.attendanceToMark,
                  href: "/portal/teacher/attendance",
                },
                {
                  label: "Submissions to review",
                  value: stats.homeworkToReview,
                  href: "/portal/teacher/homework-submissions",
                },
                {
                  label: "Assigned students",
                  value: stats.students,
                  href: "/portal/teacher/students",
                },
              ].map((row) => (
                <li key={row.label}>
                  <Link
                    href={row.href}
                    className="flex items-center justify-between px-5 py-3.5 transition-colors hover:bg-cream/60"
                  >
                    <span className="text-ink-muted">{row.label}</span>
                    <span className="font-semibold text-ink">{row.value}</span>
                  </Link>
                </li>
              ))}
            </ul>
        </Panel>

        <Panel title="Announcements">
          {announcements.length === 0 ? (
            <p className="px-5 py-6 text-[0.875rem] text-ink-muted">
              No teacher announcements at the moment.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {announcements.map((announcement) => (
                <li key={announcement.id} className="px-5 py-4">
                  <p className="text-[0.8125rem] font-semibold text-ink">
                    {announcement.title}
                  </p>
                  <p className="mt-1 line-clamp-2 text-[0.8125rem] leading-relaxed text-ink-muted">
                    {announcement.body}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
