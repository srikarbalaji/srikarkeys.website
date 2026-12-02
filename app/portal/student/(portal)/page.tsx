import type { Metadata } from "next";
import Link from "next/link";
import { requireStudentPortal } from "@/lib/auth";
import {
  EmptyState,
  PageHeader,
  Panel,
  StatTile,
} from "@/components/portal/Primitives";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { buttonClass } from "@/components/ui/Button";
import {
  formatDay,
  formatMoney,
  formatShortDate,
  formatTime,
} from "@/lib/format";
import { NotificationsPanel } from "@/components/portal/NotificationsPanel";
import { validateMeetingUrl } from "@/lib/portal/meeting";
import {
  announcementsFor,
  attendanceSummary,
  feeBalance,
  homeworkSummary,
  latestFeedback,
  latestPublishedReport,
  recentReceipts,
  upcomingClassCount,
  upcomingClasses,
} from "@/lib/portal/overview";

export const metadata: Metadata = {
  title: "Dashboard · Student & Parent Portal",
  robots: { index: false, follow: false },
};

export default async function StudentPortalPage() {
  const { user, students, student } = await requireStudentPortal();
  const firstName = user.fullName.split(" ")[0];

  if (user.role === "parent") {
    const children = students.map((child) => ({
      child,
      classes: upcomingClasses(child.id, 1),
      upcoming: upcomingClassCount(child.id, 7),
      attendance: attendanceSummary(child.id),
      homework: homeworkSummary(child.id),
      fees: feeBalance(child.id),
      report: latestPublishedReport(child.id),
    }));

    const totalUpcoming = children.reduce((sum, item) => sum + item.upcoming, 0);
    const totalHomework = children.reduce(
      (sum, item) => sum + item.homework.pending + item.homework.overdue,
      0,
    );
    const totalDue = children.reduce((sum, item) => sum + item.fees.duePaise, 0);
    const openInvoices = children.reduce(
      (sum, item) => sum + item.fees.invoiceCount,
      0,
    );
    const receipts = students
      .flatMap((child) => recentReceipts(child.id, 2))
      .sort((a, b) => b.issuedOn.localeCompare(a.issuedOn))
      .slice(0, 3);
    // Shared feedback only: latestFeedback filters on visibility = 'shared',
    // so a teacher's internal observation can never reach this panel.
    const sharedFeedback = students
      .map((child) => ({ child, item: latestFeedback(child.id) }))
      .filter((entry): entry is { child: (typeof students)[number]; item: NonNullable<ReturnType<typeof latestFeedback>> } => Boolean(entry.item));
    const announcements = announcementsFor(user.role, 2, user.id);

    return (
      <>
        <PageHeader
          eyebrow="Family overview"
          title={`Hello, ${firstName}.`}
          description={`You are viewing ${students.length === 1 ? "your child's" : "your children's"} music learning at SriKeys Academy.`}
          actions={<Badge tone="leaf">{students.length} linked {students.length === 1 ? "child" : "children"}</Badge>}
        />

        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatTile
            label="Children"
            value={students.length}
            hint={students.map((child) => child.fullName.split(" ")[0]).join(" · ")}
            icon="users"
            tone="peach"
          />
          <StatTile
            label="Upcoming classes"
            value={totalUpcoming}
            hint="In the next 7 days"
            icon="calendar"
            href="/portal/student/classes"
          />
          <StatTile
            label="Homework open"
            value={totalHomework}
            hint="Across all children"
            icon="homework"
            tone={totalHomework > 0 ? "cream" : "white"}
            href="/portal/student/homework"
          />
          <StatTile
            label="Outstanding fees"
            value={formatMoney(totalDue)}
            hint={openInvoices === 0 ? "Nothing due" : `${openInvoices} open invoice${openInvoices === 1 ? "" : "s"}`}
            icon="fees"
            tone={totalDue > 0 ? "cream" : "white"}
            href="/portal/student/fees"
          />
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-[1.35fr_1fr]">
          <Panel
            title="Children"
            description="Each child keeps their own timetable, records and report cards."
          >
            <ul className="divide-y divide-line">
              {children.map(({ child, classes, attendance, homework, report }) => {
                const next = classes[0];
                return (
                  <li key={child.id} className="px-5 py-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-display text-[1.125rem] font-semibold text-ink">
                          {child.fullName}
                        </p>
                        <p className="text-[0.8125rem] text-ink-muted">
                          {child.programme} · {child.level}
                        </p>
                      </div>
                      <form action="/api/auth/select-student" method="post">
                        <input type="hidden" name="student_id" value={child.id} />
                        <input type="hidden" name="return_to" value="/portal/student" />
                        <button type="submit" className={buttonClass("secondary", "sm")}>
                          Open {child.fullName.split(" ")[0]}
                        </button>
                      </form>
                    </div>

                    <dl className="mt-4 grid gap-3 text-[0.8125rem] sm:grid-cols-2">
                      <div>
                        <dt className="text-ink-muted">Next class</dt>
                        <dd className="mt-0.5 font-medium text-ink">
                          {next
                            ? `${formatDay(next.startsAt)} · ${formatTime(next.startsAt)}`
                            : "Not scheduled yet"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-ink-muted">Attendance</dt>
                        <dd className="mt-0.5 font-medium text-ink">
                          {attendance.total === 0
                            ? "No classes marked yet"
                            : `${attendance.rate}% of ${attendance.total} classes`}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-ink-muted">Homework</dt>
                        <dd className="mt-0.5 font-medium text-ink">
                          {homework.pending + homework.overdue === 0
                            ? "Nothing pending"
                            : `${homework.pending + homework.overdue} to do${homework.overdue > 0 ? ` · ${homework.overdue} overdue` : ""}`}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-ink-muted">Latest report</dt>
                        <dd className="mt-0.5 font-medium text-ink">
                          {report
                            ? `${report.periodLabel} · ${formatShortDate(report.publishedAt)}`
                            : "None published yet"}
                        </dd>
                      </div>
                    </dl>
                  </li>
                );
              })}
            </ul>
          </Panel>

          <div className="space-y-4">
            <Panel
              title="Latest shared feedback"
              description="Notes your child's teacher has shared with the family."
            >
              {sharedFeedback.length === 0 ? (
                <p className="px-5 py-6 text-[0.875rem] text-ink-muted">
                  No shared feedback yet. Internal teacher notes are never shown
                  here.
                </p>
              ) : (
                <ul className="divide-y divide-line">
                  {sharedFeedback.map(({ child, item }) => (
                    <li key={child.id} className="px-5 py-4">
                      <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-brand-deep">
                        {item.subject ?? "Feedback"} · {child.fullName}
                      </p>
                      <p className="mt-1.5 line-clamp-4 text-[0.875rem] leading-relaxed text-ink">
                        {item.body}
                      </p>
                      <p className="mt-2 text-[0.75rem] text-ink-muted">
                        {item.teacherName} · {formatShortDate(item.createdAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <Panel title="Recent receipts">
              {receipts.length === 0 ? (
                <p className="px-5 py-6 text-[0.875rem] text-ink-muted">
                  No payments recorded yet. Receipts appear here as fees are paid.
                </p>
              ) : (
                <ul className="divide-y divide-line">
                  {receipts.map((receipt) => (
                    <li
                      key={receipt.id}
                      className="flex flex-wrap items-baseline justify-between gap-2 px-5 py-3.5"
                    >
                      <div>
                        <p className="text-[0.8125rem] font-semibold text-ink">
                          {receipt.receiptNo}
                        </p>
                        <p className="text-[0.75rem] text-ink-muted">
                          {formatShortDate(receipt.issuedOn)}
                        </p>
                      </div>
                      <p className="text-[0.875rem] font-medium text-ink">
                        {formatMoney(receipt.amountPaise)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <Panel title="Announcements">
              {announcements.length === 0 ? (
                <p className="px-5 py-6 text-[0.875rem] text-ink-muted">
                  No announcements at the moment.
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
        </div>

        <div className="mt-5">
          <NotificationsPanel userId={user.id} />
        </div>
      </>
    );
  }

  const classes = upcomingClasses(student.id, 4);
  const next = classes[0];
  const attendance = attendanceSummary(student.id);
  const homework = homeworkSummary(student.id);
  const report = latestPublishedReport(student.id);
  const feedback = latestFeedback(student.id);
  const announcements = announcementsFor(user.role, 2, user.id);

  const meeting = next?.meetingUrl ? validateMeetingUrl(next.meetingUrl) : null;
  const joinable =
    Boolean(next) &&
    Boolean(meeting?.ok) &&
    new Date(next!.endsAt).getTime() > Date.now() - 15 * 60 * 1000;

  return (
    <>
      <PageHeader
        eyebrow="Student overview"
        title={`Hello, ${firstName}.`}
        description={`${student.programme} · ${student.level}. Here is what needs your attention this week.`}
        actions={<Badge tone="leaf">Session active</Badge>}
      />

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Next class"
          value={next ? formatDay(next.startsAt) : "None scheduled"}
          hint={next ? `${formatTime(next.startsAt)} · ${next.courseTitle}` : "Your teacher will add the next class."}
          icon="music"
          tone="peach"
        />
        <StatTile
          label="Homework open"
          value={homework.pending + homework.overdue}
          hint={
            homework.overdue > 0
              ? `${homework.overdue} overdue · ${homework.submitted} submitted`
              : `${homework.submitted} submitted this term`
          }
          icon="homework"
          tone={homework.overdue > 0 ? "cream" : "white"}
          href="/portal/student/homework"
        />
        <StatTile
          label="Attendance"
          value={attendance.total === 0 ? "—" : `${attendance.rate}%`}
          hint={
            attendance.total === 0
              ? "No classes marked yet"
              : `${attendance.present + attendance.late} of ${attendance.total} classes attended`
          }
          icon="attendance"
          href="/portal/student/attendance"
        />
        <StatTile
          label="Latest report card"
          value={report ? report.periodLabel : "Not published"}
          hint={report ? `Issued ${formatShortDate(report.publishedAt)}` : "Published reports appear here."}
          icon="reports"
          href="/portal/student/reports"
        />
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <Card className="p-6">
          {next ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="type-label text-brand-deep">Next class</p>
                  <h2 className="type-h3 mt-2">{next.courseTitle}</h2>
                  <p className="mt-2 text-[0.9375rem] text-ink">
                    {formatDay(next.startsAt)} · {formatTime(next.startsAt)}–
                    {formatTime(next.endsAt)}
                  </p>
                  <p className="mt-1 text-[0.875rem] text-ink-muted">
                    with {next.teacherName} · {next.location}
                  </p>
                </div>
                <Badge tone="leaf">Scheduled</Badge>
              </div>

              {next.topic && (
                <p className="mt-4 rounded-xl bg-cream px-4 py-3 text-[0.875rem] text-ink">
                  {next.topic}
                </p>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-2">
                {meeting?.ok && joinable ? (
                  <a
                    href={meeting.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonClass("primary", "md")}
                  >
                    Join class · {meeting.provider}
                  </a>
                ) : (
                  <span className="text-[0.8125rem] text-ink-muted">
                    The joining link appears here before the class starts.
                  </span>
                )}
                <Link
                  href="/portal/student/classes"
                  className={buttonClass("secondary", "md")}
                >
                  All classes
                </Link>
              </div>
            </>
          ) : (
            <EmptyState
              icon="calendar"
              title="No class scheduled yet"
              description="When your teacher schedules the next lesson, it appears here with its joining link."
              action={
                <Link href="/portal/student/classes" className={buttonClass("secondary", "sm")}>
                  View my classes
                </Link>
              }
            />
          )}
        </Card>

        <div className="space-y-4">
          <Panel title="Latest from your teacher">
            {feedback ? (
              <div className="px-5 py-5">
                <p className="text-[0.75rem] font-semibold uppercase tracking-wide text-brand-deep">
                  {feedback.subject ?? "Feedback"} · {feedback.teacherName}
                </p>
                <p className="mt-2 text-[0.875rem] leading-relaxed text-ink">
                  {feedback.body}
                </p>
                <p className="mt-3 text-[0.75rem] text-ink-muted">
                  {formatShortDate(feedback.createdAt)}
                </p>
              </div>
            ) : (
              <p className="px-5 py-6 text-[0.875rem] text-ink-muted">
                Lesson notes from your teacher will appear here.
              </p>
            )}
          </Panel>

          <Panel title="This week's classes">
            {classes.length === 0 ? (
              <p className="px-5 py-6 text-[0.875rem] text-ink-muted">
                Nothing scheduled in the coming days.
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {classes.slice(0, 3).map((item) => (
                  <li key={item.id} className="flex items-baseline justify-between gap-3 px-5 py-3.5">
                    <div className="min-w-0">
                      <p className="truncate text-[0.8125rem] font-semibold text-ink">
                        {item.courseTitle}
                      </p>
                      <p className="text-[0.75rem] text-ink-muted">
                        {formatDay(item.startsAt)}
                      </p>
                    </div>
                    <span className="flex-none text-[0.8125rem] font-medium text-ink">
                      {formatTime(item.startsAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>

      <div className="mt-5">
        <Panel
          title="Announcements"
          action={
            <Link
              href="/portal/student/announcements"
              className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
            >
              View all
            </Link>
          }
        >
          {announcements.length === 0 ? (
            <p className="px-5 py-6 text-[0.875rem] text-ink-muted">
              No announcements at the moment.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {announcements.map((announcement) => (
                <li key={announcement.id} className="px-5 py-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-[0.875rem] font-semibold text-ink">
                      {announcement.title}
                    </p>
                    <p className="text-[0.75rem] text-ink-muted">
                      {formatShortDate(announcement.publishedAt)}
                    </p>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[0.8125rem] leading-relaxed text-ink-muted">
                    {announcement.body}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="mt-5">
        <NotificationsPanel userId={user.id} />
      </div>
    </>
  );
}
