import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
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
import { Card } from "@/components/ui/Card";
import { buttonClass } from "@/components/ui/Button";
import { VisibilityBadge } from "@/components/portal/TeacherBadges";
import { formatDate, formatDateTime, formatTime } from "@/lib/format";
import {
  observationCounts,
  observationsForStudent,
} from "@/lib/portal/teacher-data";
import {
  attendanceSummary,
  homeworkForStudent,
  homeworkSummary,
  latestFeedback,
  latestPublishedReport,
  upcomingClasses,
  type HomeworkEntry,
  type PortalClass,
} from "@/lib/portal/overview";

export const metadata: Metadata = {
  title: "Student record · Teacher Portal",
  robots: { index: false, follow: false },
};

export default async function TeacherStudentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { students, teacher } = await requireTeacherPortal();

  // Server-side scoping: the student must be in this teacher's assigned list.
  // Anything else is a 404, so record IDs cannot be probed.
  const student = students.find((item) => item.id === id);
  if (!student) notFound();

  const classes = upcomingClasses(student.id, 4);
  const attendance = attendanceSummary(student.id);
  const homework = homeworkSummary(student.id);
  const report = latestPublishedReport(student.id);
  const feedback = latestFeedback(student.id);
  const homeworkRows = homeworkForStudent(student.id, 5);
  const observations = observationsForStudent(teacher.id, student.id, 3);
  const observationTotal = observationCounts(teacher.id, student.id);

  const classColumns: Column<PortalClass>[] = [
    {
      key: "when",
      header: "When",
      cell: (row) => (
        <span className="font-medium text-ink">
          {formatDate(row.startsAt)} · {formatTime(row.startsAt)}
        </span>
      ),
    },
    { key: "course", header: "Course", cell: (row) => row.courseTitle },
    { key: "topic", header: "Topic", secondary: true, cell: (row) => row.topic ?? "—" },
    {
      key: "status",
      header: "Status",
      align: "right",
      cell: (row) => <Badge tone="leaf">{row.status}</Badge>,
    },
  ];

  const homeworkColumns: Column<HomeworkEntry>[] = [
    {
      key: "title",
      header: "Assignment",
      cell: (row) => <span className="font-medium text-ink">{row.title}</span>,
    },
    { key: "due", header: "Due", cell: (row) => formatDate(row.dueAt) },
    {
      key: "status",
      header: "Status",
      align: "right",
      cell: (row) => (
        <Badge tone={row.status === "assigned" ? "peach" : "leaf"}>{row.status}</Badge>
      ),
    },
  ];

  return (
    <>
      <Link
        href="/portal/teacher/students"
        className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
      >
        ← My students
      </Link>

      <div className="mt-4">
        <PageHeader
          eyebrow="Assigned student"
          title={student.fullName}
          description={`${student.programme} · ${student.level} · joined ${formatDate(student.joinedOn)}`}
          actions={
            <>
              <Badge tone="leaf">Assigned to you</Badge>
              <Link
                href={`/portal/teacher/homework/new?student=${student.id}`}
                className={buttonClass("secondary", "sm")}
              >
                Assign homework
              </Link>
              <Link
                href={`/portal/teacher/reports/new?student=${student.id}`}
                className={buttonClass("secondary", "sm")}
              >
                Draft report
              </Link>
            </>
          }
        />
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Attendance"
          value={attendance.total === 0 ? "—" : `${attendance.rate}%`}
          hint={
            attendance.total === 0
              ? "No records yet"
              : `${attendance.present} present · ${attendance.late} late · ${attendance.absent} absent`
          }
          icon="attendance"
        />
        <StatTile
          label="Homework open"
          value={homework.pending + homework.overdue}
          hint={`${homework.submitted} submitted`}
          icon="homework"
          tone={homework.overdue > 0 ? "cream" : "white"}
        />
        <StatTile
          label="Next class"
          value={classes[0] ? formatDate(classes[0].startsAt) : "None"}
          hint={classes[0] ? `${formatTime(classes[0].startsAt)} · ${classes[0].courseTitle}` : "Not scheduled"}
          icon="calendar"
          tone="peach"
        />
        <StatTile
          label="Latest report"
          value={report ? report.periodLabel : "None"}
          hint={report ? formatDateTime(report.publishedAt) : "Nothing published"}
          icon="reports"
        />
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          <Panel title="Upcoming classes">
            <DataTable
              caption="Upcoming classes for this student"
              columns={classColumns}
              rows={classes}
              getRowKey={(row) => row.id}
              empty={
                <EmptyState
                  icon="calendar"
                  title="No upcoming classes"
                  description="Scheduled lessons for this student will appear here."
                />
              }
            />
          </Panel>

          <Panel
            title="Recent homework"
            action={
              <Link
                href={`/portal/teacher/homework/new?student=${student.id}`}
                className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
              >
                New homework
              </Link>
            }
          >
            <DataTable
              caption="Recent homework for this student"
              columns={homeworkColumns}
              rows={homeworkRows}
              getRowKey={(row) => row.id}
              empty={
                <EmptyState
                  icon="homework"
                  title="No homework yet"
                  description="Assignments you create for this student appear here."
                />
              }
            />
          </Panel>

          <Panel
            title="Progress observations"
            description={`${observationTotal.shared} shared · ${observationTotal.internal} internal`}
            action={
              <Link
                href={`/portal/teacher/students/${student.id}/observations`}
                className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
              >
                Record observation
              </Link>
            }
          >
            {observations.length === 0 ? (
              <p className="px-5 py-6 text-[0.875rem] text-ink-muted">
                No observations recorded yet. Record what you notice in lessons
                to inform the next report draft.
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {observations.map((entry) => (
                  <li key={entry.id} className="px-5 py-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[0.75rem] font-semibold uppercase tracking-[0.08em] text-brand-deep">
                        {entry.subject ?? "Observation"}
                      </p>
                      <VisibilityBadge visibility={entry.visibility} />
                    </div>
                    <p className="mt-1.5 line-clamp-3 text-[0.875rem] leading-relaxed text-ink-muted">
                      {entry.body}
                    </p>
                    <p className="mt-1 text-[0.75rem] text-ink-muted">
                      {formatDate(entry.observedOn ?? entry.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="type-h4">Student details</h2>
            <dl className="mt-4 divide-y divide-line">
              {[
                { label: "Programme", value: student.programme },
                { label: "Level", value: student.level },
                { label: "Joined", value: formatDate(student.joinedOn) },
                {
                  label: "Date of birth",
                  value: student.dateOfBirth ? formatDate(student.dateOfBirth) : "Not recorded",
                },
                { label: "Guardian", value: student.guardianName ?? "Not recorded" },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-baseline justify-between gap-4 py-2.5"
                >
                  <dt className="text-[0.8125rem] text-ink-muted">{row.label}</dt>
                  <dd className="text-right text-[0.875rem] font-medium text-ink">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-[0.75rem] leading-relaxed text-ink-muted">
              Financial records are not available to teacher accounts.
            </p>
          </Card>

          <Panel title="Latest feedback">
            {feedback ? (
              <div className="px-5 py-5">
                <p className="text-[0.75rem] font-semibold uppercase tracking-wide text-brand-deep">
                  {feedback.subject ?? "Feedback"}
                </p>
                <p className="mt-2 text-[0.875rem] leading-relaxed text-ink">
                  {feedback.body}
                </p>
                <p className="mt-3 text-[0.75rem] text-ink-muted">
                  {feedback.teacherName} · {formatDate(feedback.createdAt)}
                </p>
              </div>
            ) : (
              <p className="px-5 py-6 text-[0.875rem] text-ink-muted">
                No shared feedback recorded for this student yet.
              </p>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
