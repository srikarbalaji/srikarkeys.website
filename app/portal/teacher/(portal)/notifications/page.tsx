import type { Metadata } from "next";
import Link from "next/link";
import { requireTeacherPortal } from "@/lib/auth";
import { EmptyState, PageHeader, Panel, StatTile } from "@/components/portal/Primitives";
import { Badge } from "@/components/ui/Badge";
import { buttonClass } from "@/components/ui/Button";
import { formatDateTime } from "@/lib/format";
import {
  reportStatusCounts,
  submissionInboxCounts,
  teacherNotificationFeed,
} from "@/lib/portal/teacher-data";

export const metadata: Metadata = {
  title: "Notifications · Teacher Portal",
  robots: { index: false, follow: false },
};

const kindLabels: Record<string, string> = {
  submission: "Submission",
  report: "Report",
  homework: "Review",
  class: "Class",
};

const kindTones = {
  submission: "sun",
  report: "orange",
  homework: "peach",
  class: "leaf",
} as const;

export default async function TeacherNotificationsPage() {
  const { teacher } = await requireTeacherPortal();
  const items = teacherNotificationFeed(teacher.id);
  const submissions = submissionInboxCounts(teacher.id);
  const reports = reportStatusCounts(teacher.id);

  return (
    <>
      <PageHeader
        eyebrow="Academy"
        title="Notifications"
        description="Work waiting for you, derived live from your classes, homework and reports."
      />

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Submissions to review"
          value={submissions.waiting}
          hint="Student work waiting"
          icon="inbox"
          tone={submissions.waiting > 0 ? "cream" : "white"}
          href="/portal/teacher/homework-submissions"
        />
        <StatTile
          label="Returned reports"
          value={reports.returned}
          hint="Needs your revision"
          icon="reports"
          tone={reports.returned > 0 ? "cream" : "white"}
          href="/portal/teacher/reports?filter=returned"
        />
        <StatTile
          label="Drafts"
          value={reports.draft}
          hint="Not yet submitted"
          icon="reports"
          href="/portal/teacher/reports?filter=draft"
        />
        <StatTile
          label="Total notices"
          value={items.length}
          hint="Across all categories"
          icon="bell"
          tone="peach"
        />
      </div>

      <div className="mt-5">
        <Panel title="Your notices" description="Newest first.">
          {items.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon="bell"
                title="Nothing needs your attention"
                description="New submissions, returned reports and review reminders appear here."
              />
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-start justify-between gap-3 px-5 py-4"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={kindTones[item.kind] ?? "outline"}>
                        {kindLabels[item.kind] ?? item.kind}
                      </Badge>
                      <p className="text-[0.875rem] font-semibold text-ink">
                        {item.title}
                      </p>
                    </div>
                    {item.body && (
                      <p className="mt-1 text-[0.8125rem] text-ink-muted">
                        {item.body}
                      </p>
                    )}
                    <p className="mt-1 text-[0.75rem] text-ink-muted">
                      {formatDateTime(item.createdAt)}
                    </p>
                  </div>
                  <Link
                    href={item.href}
                    className={buttonClass("secondary", "sm")}
                  >
                    Open
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <p className="mt-4 text-[0.75rem] leading-relaxed text-ink-muted">
        These notices are calculated from your own records on each visit, so they
        cannot fall out of step with the work itself. Academy announcements are
        listed separately.
      </p>
    </>
  );
}
