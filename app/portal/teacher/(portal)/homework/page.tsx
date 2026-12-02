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
import { HomeworkCategoryBadge } from "@/components/portal/TeacherBadges";
import { Badge } from "@/components/ui/Badge";
import { buttonClass } from "@/components/ui/Button";
import { formatShortDate } from "@/lib/format";
import { submissionInboxCounts, teacherHomeworkList } from "@/lib/portal/teacher-data";
import type { TeacherHomeworkSummary } from "@/lib/portal/teacher-data";
import { teacherErrorMessage } from "@/lib/portal/teacher-messages";

export const metadata: Metadata = {
  title: "Homework · Teacher Portal",
  robots: { index: false, follow: false },
};

const filters = [
  { key: "all", label: "All" },
  { key: "open", label: "Open" },
  { key: "review", label: "To review" },
];

export default async function TeacherHomeworkPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string; error?: string }>;
}) {
  const { teacher } = await requireTeacherPortal();
  const { filter, error } = await searchParams;
  const active = filters.some((entry) => entry.key === filter) ? filter! : "all";

  const rows = teacherHomeworkList(teacher.id, { filter: active });
  const all = teacherHomeworkList(teacher.id, { limit: 200 });
  const counts = submissionInboxCounts(teacher.id);
  const overdue = all.reduce((sum, row) => sum + row.overdueCount, 0);

  const columns: Column<TeacherHomeworkSummary>[] = [
    {
      key: "title",
      header: "Assignment",
      cell: (row) => (
        <span>
          <Link
            href={`/portal/teacher/homework/${row.id}`}
            className="font-semibold text-ink underline decoration-line underline-offset-4 hover:decoration-brand"
          >
            {row.title}
          </Link>
          <span className="block text-[0.75rem] text-ink-muted">
            {row.courseTitle}
          </span>
        </span>
      ),
    },
    {
      key: "issued",
      header: "Issued",
      secondary: true,
      cell: (row) => (row.issuedOn ? formatShortDate(row.issuedOn) : "—"),
    },
    {
      key: "due",
      header: "Due",
      cell: (row) => formatShortDate(row.dueAt),
    },
    {
      key: "students",
      header: "Students",
      secondary: true,
      cell: (row) => row.assignedCount,
    },
    {
      key: "submissions",
      header: "Submissions",
      cell: (row) => (
        <span className="inline-flex items-center gap-2">
          <span className="text-ink">{row.submittedCount} waiting</span>
          {row.reviewedCount > 0 && (
            <span className="text-[0.75rem] text-ink-muted">
              {row.reviewedCount} reviewed
            </span>
          )}
        </span>
      ),
    },
    {
      key: "open",
      header: "",
      align: "right",
      cell: (row) => (
        <Link
          href={`/portal/teacher/homework/${row.id}`}
          className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
        >
          Open
        </Link>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Teaching"
        title="Homework"
        description="Set work for the students assigned to you. Students and their linked parents see each assignment, its attachments and your feedback."
        actions={
          <Link href="/portal/teacher/homework/new" className={buttonClass("primary", "md")}>
            New homework
          </Link>
        }
      />

      {error && (
        <div className="mt-5">
          <Alert tone="error" title="Homework not saved">
            {teacherErrorMessage(error)}
          </Alert>
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Assignments"
          value={all.length}
          hint="Set by you"
          icon="homework"
          tone="peach"
        />
        <StatTile
          label="Awaiting review"
          value={counts.waiting}
          hint="Student submissions"
          icon="inbox"
          tone={counts.waiting > 0 ? "cream" : "white"}
          href="/portal/teacher/homework-submissions"
        />
        <StatTile
          label="Reviewed"
          value={counts.reviewed}
          hint="Feedback returned"
          icon="attendance"
        />
        <StatTile
          label="Overdue"
          value={overdue}
          hint="Assignments past their due date"
          icon="calendar"
          tone={overdue > 0 ? "cream" : "white"}
        />
      </div>

      <div className="mt-5">
        <Panel
          title="Your assignments"
          description="Only homework you created appears here."
          action={
            <div className="flex flex-wrap gap-1.5">
              {filters.map((entry) => (
                <Link
                  key={entry.key}
                  href={`/portal/teacher/homework${entry.key === "all" ? "" : `?filter=${entry.key}`}`}
                  className={`rounded-pill px-3 py-1.5 text-[0.75rem] font-semibold transition-colors ${
                    active === entry.key
                      ? "bg-brand/15 text-brand-deep"
                      : "text-ink-muted hover:bg-cream hover:text-ink"
                  }`}
                >
                  {entry.label}
                </Link>
              ))}
            </div>
          }
        >
          <DataTable
            caption="Homework you have set"
            columns={columns}
            rows={rows}
            getRowKey={(row) => row.id}
            empty={
              <EmptyState
                icon="homework"
                title="No homework in this view"
                description="Create an assignment for one or more of your students. Attachments are optional."
                action={
                  <Link
                    href="/portal/teacher/homework/new"
                    className={buttonClass("secondary", "sm")}
                  >
                    New homework
                  </Link>
                }
              />
            }
          />
        </Panel>
      </div>

      <p className="mt-4 flex flex-wrap items-center gap-3 text-[0.75rem] text-ink-muted">
        <span className="inline-flex items-center gap-1.5">
          <Badge tone="sun">Submitted</Badge> waiting for your review
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Badge tone="leaf">Reviewed</Badge> feedback completed
        </span>
        <HomeworkCategoryBadge category="other" /> general work
      </p>
    </>
  );
}
