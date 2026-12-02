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
import { ReportStatusBadge } from "@/components/portal/TeacherBadges";
import { buttonClass } from "@/components/ui/Button";
import { formatDateTime } from "@/lib/format";
import {
  reportStatusCounts,
  teacherReports,
  type TeacherReportRow,
} from "@/lib/portal/teacher-data";
import { teacherErrorMessage } from "@/lib/portal/teacher-messages";

export const metadata: Metadata = {
  title: "Progress Reports · Teacher Portal",
  robots: { index: false, follow: false },
};

const filters = [
  { key: "all", label: "All" },
  { key: "draft", label: "Drafts" },
  { key: "returned", label: "Returned" },
  { key: "submitted", label: "With academy" },
  { key: "published", label: "Published" },
];

const kindLabels: Record<string, string> = {
  monthly: "Monthly",
  quarterly: "Quarterly",
};

export default async function TeacherReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string; error?: string }>;
}) {
  const { teacher } = await requireTeacherPortal();
  const { filter, error } = await searchParams;
  const active = filters.some((entry) => entry.key === filter) ? filter! : "all";
  const rows = teacherReports(teacher.id, { filter: active });
  const counts = reportStatusCounts(teacher.id);

  const columns: Column<TeacherReportRow>[] = [
    {
      key: "student",
      header: "Student",
      cell: (row) => (
        <span>
          <Link
            href={`/portal/teacher/reports/${row.id}`}
            className="font-semibold text-ink underline decoration-line underline-offset-4 hover:decoration-brand"
          >
            {row.studentName}
          </Link>
          <span className="block text-[0.75rem] text-ink-muted">
            {kindLabels[row.kind] ?? row.kind} report
          </span>
        </span>
      ),
    },
    {
      key: "period",
      header: "Period",
      cell: (row) => row.periodLabel,
    },
    {
      key: "grades",
      header: "Categories",
      secondary: true,
      cell: (row) => `${row.gradeCount} of 7`,
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => <ReportStatusBadge status={row.status} />,
    },
    {
      key: "updated",
      header: "Updated",
      secondary: true,
      cell: (row) =>
        row.updatedAt ? formatDateTime(row.updatedAt) : "—",
    },
    {
      key: "open",
      header: "",
      align: "right",
      cell: (row) => (
        <Link
          href={`/portal/teacher/reports/${row.id}`}
          className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
        >
          {row.status === "draft" || row.status === "returned" ? "Edit" : "Open"}
        </Link>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Assessment"
        title="Progress reports"
        description="Draft assessments using the seven SriKeys categories, then submit them to the academy for review. Teachers cannot publish reports."
        actions={
          <Link href="/portal/teacher/reports/new" className={buttonClass("primary", "md")}>
            New draft
          </Link>
        }
      />

      {error && (
        <div className="mt-5">
          <Alert tone="error" title="Action not completed">
            {teacherErrorMessage(error)}
          </Alert>
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Drafts"
          value={counts.draft}
          hint="Still with you"
          icon="reports"
          tone={counts.draft > 0 ? "cream" : "white"}
        />
        <StatTile
          label="Returned"
          value={counts.returned}
          hint="Needs your revision"
          icon="reports"
          tone={counts.returned > 0 ? "cream" : "white"}
        />
        <StatTile
          label="With academy"
          value={counts.submitted}
          hint="Submitted for review"
          icon="shield"
          tone="peach"
        />
        <StatTile
          label="Published"
          value={counts.published}
          hint="Visible to families"
          icon="attendance"
        />
      </div>

      <div className="mt-5">
        <Panel
          title="Your reports"
          description="Reports you drafted. Publication is an academy action."
          action={
            <div className="flex flex-wrap gap-1.5">
              {filters.map((entry) => (
                <Link
                  key={entry.key}
                  href={`/portal/teacher/reports${entry.key === "all" ? "" : `?filter=${entry.key}`}`}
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
            caption="Progress reports you drafted"
            columns={columns}
            rows={rows}
            getRowKey={(row) => row.id}
            empty={
              <EmptyState
                icon="reports"
                title="No reports in this view"
                description="Start a draft for one of your assigned students. It stays private until you submit it to the academy."
                action={
                  <Link
                    href="/portal/teacher/reports/new"
                    className={buttonClass("secondary", "sm")}
                  >
                    New draft
                  </Link>
                }
              />
            }
          />
        </Panel>
      </div>

      <div className="mt-5">
        <Alert tone="info" title="How reports move">
          Draft → Submitted for academy review → Published by the academy.
          Returned reports come back to you with a reviewer&apos;s note. Every
          submission keeps a revision snapshot, so earlier versions are never
          overwritten.
        </Alert>
      </div>
    </>
  );
}
