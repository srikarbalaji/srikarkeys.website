import type { Metadata } from "next";
import Link from "next/link";
import { requireAdminPortal } from "@/lib/auth";
import {
  DataTable,
  EmptyState,
  PageHeader,
  Panel,
  StatTile,
  type Column,
} from "@/components/portal/Primitives";
import { Badge } from "@/components/ui/Badge";
import { formatMoney, formatShortDate } from "@/lib/format";
import {
  adminAttention,
  adminStats,
  recentEnquiries,
  type EnquirySummary,
} from "@/lib/portal/overview";
import { libraryCounts, resourceCounts } from "@/lib/admin/library";
import { announcementCounts } from "@/lib/admin/announcements";
import { auditSummary } from "@/lib/admin/audit";

export const metadata: Metadata = {
  title: "Dashboard · Admin Portal",
  robots: { index: false, follow: false },
};

export default async function AdminPortalPage() {
  const { user } = await requireAdminPortal();
  const firstName = user.fullName.split(" ")[0];
  const stats = adminStats();
  const attention = adminAttention();
  const enquiries = recentEnquiries(4);
  const videos = libraryCounts("video");
  const resources = resourceCounts();
  const notices = announcementCounts();
  const audit = auditSummary();

  const columns: Column<EnquirySummary>[] = [
    {
      key: "family",
      header: "Family",
      cell: (row) => (
        <span className="font-medium text-ink">{row.guardianName}</span>
      ),
    },
    {
      key: "student",
      header: "Student",
      cell: (row) => row.studentName,
    },
    { key: "course", header: "Programme", secondary: true, cell: (row) => row.course },
    {
      key: "received",
      header: "Received",
      align: "right",
      cell: (row) => formatShortDate(row.createdAt),
    },
    {
      key: "status",
      header: "Status",
      align: "right",
      cell: (row) => (
        <Badge tone={row.status === "new" ? "orange" : "outline"}>{row.status}</Badge>
      ),
    },
  ];

  const attentionRows = [
    {
      label: "Report cards awaiting review",
      value: attention.reportsToReview,
      href: "/portal/admin/reports",
    },
    {
      label: "Homework past its due date",
      value: attention.homeworkOverdue,
      href: "/portal/admin/homework",
    },
    {
      label: "Invoices overdue",
      value: attention.feesOverdue,
      href: "/portal/admin/fees",
    },
    {
      label: "New website enquiries",
      value: attention.newEnquiries,
      href: "/portal/admin/enquiries",
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Academy overview"
        title={`Hello, ${firstName}.`}
        description="A single view of students, teaching and fees. Every figure below comes from the academy database."
        actions={<Badge tone="sun">Administrator</Badge>}
      />

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Active students"
          value={stats.activeStudents}
          hint="Currently enrolled"
          icon="users"
          tone="peach"
          href="/portal/admin/students"
        />
        <StatTile
          label="Teachers"
          value={stats.activeTeachers}
          hint="Teaching accounts"
          icon="shield"
          href="/portal/admin/teachers"
        />
        <StatTile
          label="Today's classes"
          value={stats.todayClasses}
          hint="Excluding cancellations"
          icon="classes"
          href="/portal/admin/classes"
        />
        <StatTile
          label="Outstanding fees"
          value={formatMoney(stats.outstandingPaise)}
          hint="Across all open invoices"
          icon="fees"
          tone={stats.outstandingPaise > 0 ? "cream" : "white"}
          href="/portal/admin/fees"
        />
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Library videos"
          value={videos.published}
          hint={`${videos.draft} draft${videos.draft === 1 ? "" : "s"} · ${videos.archived} archived`}
          icon="video"
          tone="peach"
          href="/portal/admin/videos"
        />
        <StatTile
          label="Learning resources"
          value={resources.published}
          hint={`${resources.draft} draft${resources.draft === 1 ? "" : "s"} · ${resources.archived} archived`}
          icon="resources"
          href="/portal/admin/resources"
        />
        <StatTile
          label="Published notices"
          value={notices.published}
          hint={`${notices.draft} draft${notices.draft === 1 ? "" : "s"} · ${notices.archived} archived`}
          icon="announcements"
          href="/portal/admin/announcements"
        />
        <StatTile
          label="Audit events today"
          value={audit.today}
          hint={`${audit.total} recorded in total`}
          icon="shield"
          tone="leaf"
          href="/portal/admin/audit"
        />
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Panel
          title="Recent enquiries"
          description="Submitted through the public website contact form."
          action={
            <Link
              href="/portal/admin/enquiries"
              className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
            >
              View all
            </Link>
          }
        >
          <DataTable
            caption="Most recent website enquiries"
            columns={columns}
            rows={enquiries}
            getRowKey={(row) => row.id}
            empty={
              <EmptyState
                icon="enquiries"
                title="No enquiries yet"
                description="Enquiries submitted through the website appear here for follow-up."
              />
            }
          />
        </Panel>

        <Panel title="Needs attention">
          <ul className="divide-y divide-line text-[0.875rem]">
            {attentionRows.map((row) => (
              <li key={row.label}>
                <Link
                  href={row.href}
                  className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-cream/60"
                >
                  <span className="text-ink-muted">{row.label}</span>
                  <span className="font-semibold text-ink">{row.value}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}
