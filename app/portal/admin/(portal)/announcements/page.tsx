import type { Metadata } from "next";
import Link from "next/link";
import { requireAdminPortal } from "@/lib/auth";
import {
  announcementAudienceLabels,
  announcementAudiences,
  announcementCounts,
  listAnnouncements,
  type AnnouncementRow,
} from "@/lib/admin/announcements";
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
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { formatShortDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Announcements · Admin Portal",
  robots: { index: false, follow: false },
};

export default async function AdminAnnouncementsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; audience?: string; error?: string }>;
}) {
  await requireAdminPortal();
  const { q, status, audience, error } = await searchParams;
  const search = (q ?? "").trim();
  const activeStatus = (status ?? "").trim();
  const activeAudience = (audience ?? "").trim();

  const announcements = listAnnouncements({
    q: search || undefined,
    status: activeStatus || undefined,
    audience: activeAudience || undefined,
  });
  const counts = announcementCounts();

  const columns: Column<AnnouncementRow>[] = [
    {
      key: "notice",
      header: "Notice",
      cell: (row) => (
        <div className="min-w-0">
          <Link
            href={`/portal/admin/announcements/${row.id}`}
            className="font-semibold text-ink underline decoration-transparent underline-offset-4 transition-colors hover:decoration-brand"
          >
            {row.title}
          </Link>
          <p className="mt-0.5 line-clamp-1 max-w-[60ch] text-[0.75rem] text-ink-muted">
            {row.body}
          </p>
          <p className="mt-1 flex flex-wrap gap-1.5">
            {row.pinned === 1 && <Badge tone="sun">Pinned</Badge>}
            {row.audience === "student" && row.studentName && (
              <Badge tone="peach">{row.studentName}</Badge>
            )}
            {row.audience === "course" && row.courseTitle && (
              <Badge tone="peach">{row.courseTitle}</Badge>
            )}
          </p>
        </div>
      ),
    },
    {
      key: "audience",
      header: "Audience",
      cell: (row) => announcementAudienceLabels[row.audience] ?? row.audience,
    },
    {
      key: "state",
      header: "State",
      cell: (row) => (
        <Badge tone={row.status === "published" ? "leaf" : row.status === "archived" ? "outline" : "sun"}>
          {row.status === "published" ? "Published" : row.status === "archived" ? "Archived" : "Draft"}
        </Badge>
      ),
    },
    {
      key: "published",
      header: "Published",
      align: "right",
      secondary: true,
      cell: (row) => formatShortDate(row.publishedAt),
    },
    {
      key: "open",
      header: "",
      align: "right",
      cell: (row) => (
        <Link
          href={`/portal/admin/announcements/${row.id}`}
          className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
        >
          Manage
        </Link>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Communication"
        title="Announcements"
        description="Write notices, choose exactly who receives them, and archive old ones without losing the record."
        actions={<ButtonLink href="/portal/admin/announcements/new">New announcement</ButtonLink>}
      />

      {error && (
        <div className="mt-5">
          <Alert tone="error" title="Action not completed">
            {adminErrorMessage(error)}
          </Alert>
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="All notices" value={counts.total} icon="announcements" />
        <StatTile label="Published" value={counts.published} tone="leaf" hint="Visible to their audience" />
        <StatTile label="Drafts" value={counts.draft} tone="peach" hint="Not delivered" />
        <StatTile label="Archived" value={counts.archived} hint="Retired, kept for records" />
      </div>

      <form
        method="get"
        role="search"
        className="mt-5 flex flex-wrap items-end gap-3 rounded-card border border-line bg-white p-4"
      >
        <label className="min-w-[14rem] flex-1">
          <span className="text-[0.75rem] font-semibold uppercase tracking-[0.08em] text-ink-muted">
            Search
          </span>
          <input
            type="search"
            name="q"
            defaultValue={search}
            placeholder="Title or notice text"
            className="mt-1 block w-full rounded-xl border border-line bg-white px-3 py-2 text-[0.875rem] text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
        </label>
        <label>
          <span className="text-[0.75rem] font-semibold uppercase tracking-[0.08em] text-ink-muted">
            State
          </span>
          <select
            name="status"
            defaultValue={activeStatus}
            className="mt-1 block rounded-xl border border-line bg-white px-3 py-2 text-[0.875rem] text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          >
            <option value="">All states</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
        </label>
        <label>
          <span className="text-[0.75rem] font-semibold uppercase tracking-[0.08em] text-ink-muted">
            Audience
          </span>
          <select
            name="audience"
            defaultValue={activeAudience}
            className="mt-1 block rounded-xl border border-line bg-white px-3 py-2 text-[0.875rem] text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          >
            <option value="">All audiences</option>
            {announcementAudiences.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          className="rounded-pill bg-brand px-4 py-2 text-[0.875rem] font-semibold text-white hover:bg-brand-deep"
        >
          Filter
        </button>
        {(search || activeStatus || activeAudience) && (
          <Link
            href="/portal/admin/announcements"
            className="rounded-pill border border-line px-4 py-2 text-[0.875rem] font-semibold text-ink hover:border-brand"
          >
            Clear
          </Link>
        )}
      </form>

      <div className="mt-5">
        <Panel
          title={`${announcements.length} notice${announcements.length === 1 ? "" : "s"}`}
          description="Pinned notices first, then newest."
        >
          <DataTable
            caption="Announcements"
            columns={columns}
            rows={announcements}
            getRowKey={(row) => row.id}
            empty={
              <EmptyState
                icon="bell"
                title={search || activeStatus || activeAudience ? "No notices match" : "No announcements yet"}
                description={
                  search || activeStatus || activeAudience
                    ? "Try a different search or filter."
                    : "Write the first notice for students, parents or teachers."
                }
                action={<ButtonLink href="/portal/admin/announcements/new">New announcement</ButtonLink>}
              />
            }
          />
        </Panel>
      </div>
    </>
  );
}
