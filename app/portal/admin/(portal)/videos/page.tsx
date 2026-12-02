import type { Metadata } from "next";
import Link from "next/link";
import { requireAdminPortal } from "@/lib/auth";
import {
  libraryCategories,
  libraryCounts,
  libraryKindLabels,
  listLibrary,
  type LibraryRow,
} from "@/lib/admin/library";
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
  title: "Video Library · Admin Portal",
  robots: { index: false, follow: false },
};

const providerLabels: Record<string, string> = {
  youtube: "YouTube",
  vimeo: "Vimeo",
  direct: "Direct file",
};

export default async function AdminVideosPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
    category?: string;
    error?: string;
  }>;
}) {
  await requireAdminPortal();
  const { q, status, category, error } = await searchParams;
  const search = (q ?? "").trim();
  const activeStatus = (status ?? "").trim();
  const activeCategory = (category ?? "").trim();

  const videos = listLibrary("video", {
    q: search || undefined,
    status: activeStatus || undefined,
    category: activeCategory || undefined,
  });
  const counts = libraryCounts("video");

  const columns: Column<LibraryRow>[] = [
    {
      key: "video",
      header: "Video",
      cell: (row) => (
        <div className="min-w-0">
          <Link
            href={`/portal/admin/videos/${row.id}`}
            className="font-semibold text-ink underline decoration-transparent underline-offset-4 transition-colors hover:decoration-brand"
          >
            {row.title}
          </Link>
          {row.description && (
            <p className="mt-0.5 line-clamp-1 max-w-[60ch] text-[0.75rem] text-ink-muted">
              {row.description}
            </p>
          )}
          <p className="mt-1 flex flex-wrap gap-1.5">
            <Badge tone={row.fileId ? "leaf" : "outline"}>
              {row.fileId ? "Uploaded file" : row.videoProvider ? providerLabels[row.videoProvider] ?? "Hosted" : "No source"}
            </Badge>
            {row.category && <Badge tone="peach">{row.category}</Badge>}
          </p>
        </div>
      ),
    },
    {
      key: "audience",
      header: "Audience",
      secondary: true,
      cell: (row) =>
        row.audience === "student"
          ? row.studentName ?? "One student"
          : row.audience === "course"
            ? row.courseTitle ?? "Course group"
            : "Every student",
    },
    {
      key: "state",
      header: "State",
      cell: (row) => (
        <Badge tone={row.archivedAt ? "outline" : row.isPublished ? "leaf" : "sun"}>
          {row.archivedAt ? "Archived" : row.isPublished ? "Published" : "Draft"}
        </Badge>
      ),
    },
    {
      key: "created",
      header: "Added",
      align: "right",
      secondary: true,
      cell: (row) => formatShortDate(row.createdAt),
    },
    {
      key: "open",
      header: "",
      align: "right",
      cell: (row) => (
        <Link
          href={`/portal/admin/videos/${row.id}`}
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
        eyebrow="Library"
        title="Video Library"
        description="Add lesson recordings, demonstrations and hosted videos, then control exactly who can watch them."
        actions={
          <ButtonLink href="/portal/admin/videos/new">Add video</ButtonLink>
        }
      />

      {error && (
        <div className="mt-5">
          <Alert tone="error" title="Action not completed">
            {adminErrorMessage(error)}
          </Alert>
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="All videos" value={counts.total} icon="video" />
        <StatTile label="Published" value={counts.published} tone="leaf" hint="Visible to their audience" />
        <StatTile label="Drafts" value={counts.draft} tone="peach" hint="Not visible to anyone yet" />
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
            placeholder="Title or description"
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
            Category
          </span>
          <select
            name="category"
            defaultValue={activeCategory}
            className="mt-1 block rounded-xl border border-line bg-white px-3 py-2 text-[0.875rem] text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          >
            <option value="">All categories</option>
            {libraryCategories.map((option) => (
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
        {(search || activeStatus || activeCategory) && (
          <Link
            href="/portal/admin/videos"
            className="rounded-pill border border-line px-4 py-2 text-[0.875rem] font-semibold text-ink hover:border-brand"
          >
            Clear
          </Link>
        )}
      </form>

      <div className="mt-5">
        <Panel
          title={`${videos.length} ${libraryKindLabels.video.toLowerCase()}${videos.length === 1 ? "" : "s"}`}
          description="Every row comes from the academy database."
        >
          <DataTable
            caption="Video library"
            columns={columns}
            rows={videos}
            getRowKey={(row) => row.id}
            empty={
              <EmptyState
                icon="video"
                title={search || activeStatus || activeCategory ? "No videos match" : "No videos yet"}
                description={
                  search || activeStatus || activeCategory
                    ? "Try a different search, state or category."
                    : "Add the first lesson recording to the library."
                }
                action={<ButtonLink href="/portal/admin/videos/new">Add video</ButtonLink>}
              />
            }
          />
        </Panel>
      </div>
    </>
  );
}
