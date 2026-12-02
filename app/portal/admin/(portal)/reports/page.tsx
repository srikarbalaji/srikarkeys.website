import type { Metadata } from "next";
import Link from "next/link";
import { requireAdminPortal } from "@/lib/auth";
import {
  adminReportCounts,
  listAdminReports,
  type AdminReportRow,
} from "@/lib/admin/reports";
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
import { ReportStatusBadge } from "@/components/portal/TeacherBadges";
import { formatDateTime } from "@/lib/format";

export const metadata: Metadata = {
  title: "Reports · Admin Portal",
  robots: { index: false, follow: false },
};

const filters = [
  { key: "all", label: "All" },
  { key: "submitted", label: "Awaiting review" },
  { key: "returned", label: "Returned" },
  { key: "draft", label: "Drafts" },
  { key: "published", label: "Published" },
] as const;

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; error?: string }>;
}) {
  await requireAdminPortal();
  const query = await searchParams;
  const activeFilter = filters.some((entry) => entry.key === query.status)
    ? (query.status as string)
    : "all";

  const reports = listAdminReports(
    activeFilter === "all" ? {} : { status: activeFilter },
  );
  const counts = adminReportCounts();

  const columns: Column<AdminReportRow>[] = [
    {
      key: "student",
      header: "Student",
      cell: (row) => (
        <div>
          <Link
            href={`/portal/admin/reports/${row.id}`}
            className="font-semibold text-ink underline decoration-transparent underline-offset-4 transition-colors hover:decoration-brand"
          >
            {row.studentName}
          </Link>
          <p className="mt-0.5 text-[0.75rem] text-ink-muted">
            {row.teacherName ?? "No teacher on record"}
          </p>
        </div>
      ),
    },
    {
      key: "period",
      header: "Period",
      cell: (row) => (
        <div>
          <p className="text-ink">{row.periodLabel}</p>
          <p className="text-[0.75rem] text-ink-muted">
            {row.kind === "monthly" ? "Monthly" : "Quarterly"}
          </p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => <ReportStatusBadge status={row.status} />,
    },
    {
      key: "grades",
      header: "Grades",
      secondary: true,
      cell: (row) => `${row.gradeCount} of 7`,
    },
    {
      key: "revision",
      header: "Revision",
      secondary: true,
      cell: (row) => (row.revisionNo > 0 ? `R${row.revisionNo}` : "—"),
    },
    {
      key: "updated",
      header: "Updated",
      secondary: true,
      cell: (row) => (row.updatedAt ? formatDateTime(row.updatedAt) : "—"),
    },
    {
      key: "open",
      header: "",
      align: "right",
      cell: (row) => (
        <Link
          href={`/portal/admin/reports/${row.id}`}
          className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
        >
          {row.status === "submitted" ? "Review" : "Open"}
        </Link>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Teaching"
        title="Progress reports"
        description="Review what teachers submit, publish approved report cards to the student and their linked parents, or return a report with guidance. Every publication is recorded."
      />

      {query.error && (
        <div className="mt-5">
          <Alert tone="error" title="Action not completed">
            {adminErrorMessage(query.error)}
          </Alert>
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Awaiting review"
          value={counts.submitted}
          hint="Submitted by teachers"
          icon="reports"
          tone={counts.submitted > 0 ? "cream" : "white"}
        />
        <StatTile
          label="Returned"
          value={counts.returned}
          hint="With the teacher for revision"
          icon="inbox"
          tone={counts.returned > 0 ? "peach" : "white"}
        />
        <StatTile label="Drafts" value={counts.draft} hint="Not submitted yet" icon="enquiries" />
        <StatTile
          label="Published"
          value={counts.published}
          hint="Live report cards"
          icon="shield"
          tone="leaf"
        />
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {filters.map((filter) => (
          <Link
            key={filter.key}
            href={
              filter.key === "all"
                ? "/portal/admin/reports"
                : `/portal/admin/reports?status=${filter.key}`
            }
            aria-current={activeFilter === filter.key ? "page" : undefined}
            className={
              activeFilter === filter.key
                ? "rounded-pill bg-ink px-4 py-2 text-[0.8125rem] font-semibold text-cream"
                : "rounded-pill border border-line bg-white px-4 py-2 text-[0.8125rem] font-semibold text-ink-muted transition-colors hover:border-brand hover:text-ink"
            }
          >
            {filter.label}
          </Link>
        ))}
      </div>

      <div className="mt-4">
        <Panel
          title={`${reports.length} report${reports.length === 1 ? "" : "s"}`}
          description="Reports awaiting review come first. Every figure comes from the academy database."
        >
          <DataTable
            caption="All progress reports"
            columns={columns}
            rows={reports}
            getRowKey={(row) => row.id}
            empty={
              <EmptyState
                icon="reports"
                title="No reports in this view"
                description="Reports appear here as soon as a teacher saves or submits one."
              />
            }
          />
        </Panel>
      </div>

      <div className="mt-5">
        <Alert tone="info" title="How review and publication work">
          A submitted report locks for the teacher. Publish it to make it visible
          to the student and every linked parent, or return it with a note to
          reopen it; the teacher edits and resubmits, and a new revision is added
          without touching earlier ones. A published card can be recalled for
          correction, and both the review and publication trails are kept.
        </Alert>
      </div>
    </>
  );
}
