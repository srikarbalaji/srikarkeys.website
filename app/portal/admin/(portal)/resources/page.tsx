import type { Metadata } from "next";
import Link from "next/link";
import { requireAdminPortal } from "@/lib/auth";
import {
  libraryCategories,
  listResources,
  materialLabel,
  resourceCounts,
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
  title: "Learning Resources · Admin Portal",
  robots: { index: false, follow: false },
};

export default async function AdminResourcesPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
    category?: string;
    kind?: string;
    error?: string;
  }>;
}) {
  await requireAdminPortal();
  const { q, status, category, kind, error } = await searchParams;
  const search = (q ?? "").trim();
  const activeStatus = (status ?? "").trim();
  const activeCategory = (category ?? "").trim();
  const activeKind = kind === "pdf" || kind === "link" ? kind : undefined;

  const resources = listResources({
    q: search || undefined,
    status: activeStatus || undefined,
    category: activeCategory || undefined,
    kind: activeKind,
  });
  const counts = resourceCounts();

  const columns: Column<LibraryRow>[] = [
    {
      key: "item",
      header: "Resource",
      cell: (row) => (
        <div className="min-w-0">
          <Link
            href={`/portal/admin/resources/${row.id}`}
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
            <Badge tone={row.kind === "pdf" ? "peach" : "outline"}>
              {row.kind === "pdf" ? "PDF" : "Link"}
            </Badge>
            {row.materialType && (
              <Badge tone="outline">{materialLabel(row.materialType)}</Badge>
            )}
            {row.fileId ? (
              <Badge tone="leaf">File attached</Badge>
            ) : (
              <Badge tone="sun">No file</Badge>
            )}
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
    { key: "level", header: "Level", secondary: true, cell: (row) => row.level ?? "—" },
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
      key: "added",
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
          href={`/portal/admin/resources/${row.id}`}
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
        title="Learning Resources"
        description="PDF study material, worksheets, practice exercises, exam preparation, theory notes and external references."
        actions={
          <>
            <ButtonLink href="/portal/admin/resources/new?kind=link" variant="secondary">
              Add link
            </ButtonLink>
            <ButtonLink href="/portal/admin/resources/new?kind=pdf">Upload document</ButtonLink>
          </>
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
        <StatTile label="All resources" value={counts.total} icon="resources" />
        <StatTile label="Published" value={counts.published} tone="leaf" hint="Visible to their audience" />
        <StatTile label="Drafts" value={counts.draft} tone="peach" hint="Hidden from the portals" />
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
            Type
          </span>
          <select
            name="kind"
            defaultValue={activeKind ?? ""}
            className="mt-1 block rounded-xl border border-line bg-white px-3 py-2 text-[0.875rem] text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          >
            <option value="">All types</option>
            <option value="pdf">PDF documents</option>
            <option value="link">External links</option>
          </select>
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
        {(search || activeStatus || activeCategory || activeKind) && (
          <Link
            href="/portal/admin/resources"
            className="rounded-pill border border-line px-4 py-2 text-[0.875rem] font-semibold text-ink hover:border-brand"
          >
            Clear
          </Link>
        )}
      </form>

      <div className="mt-5">
        <Panel
          title={`${resources.length} resource${resources.length === 1 ? "" : "s"}`}
          description="Files are stored privately and downloaded through an authenticated route."
        >
          <DataTable
            caption="Learning resources"
            columns={columns}
            rows={resources}
            getRowKey={(row) => row.id}
            empty={
              <EmptyState
                icon="resources"
                title={search || activeStatus || activeCategory || activeKind ? "No resources match" : "No resources yet"}
                description={
                  search || activeStatus || activeCategory || activeKind
                    ? "Try a different search or filter."
                    : "Upload the first worksheet or reference for your students."
                }
                action={<ButtonLink href="/portal/admin/resources/new?kind=pdf">Upload document</ButtonLink>}
              />
            }
          />
        </Panel>
      </div>
    </>
  );
}
