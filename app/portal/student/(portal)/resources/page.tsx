import type { Metadata } from "next";
import Link from "next/link";
import { requireStudentPortal } from "@/lib/auth";
import { EmptyState, PageHeader, Panel } from "@/components/portal/Primitives";
import { Badge } from "@/components/ui/Badge";
import { formatShortDate } from "@/lib/format";
import { materialLabel } from "@/lib/admin/library";
import { libraryItems } from "@/lib/portal/student-data";

export const metadata: Metadata = {
  title: "Learning resources · Student & Parent Portal",
  robots: { index: false, follow: false },
};

export default async function ResourcesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const { student } = await requireStudentPortal();
  const { q, category } = await searchParams;
  const search = (q ?? "").trim();
  const activeCategory = (category ?? "").trim();

  const all = libraryItems(student.id, { kinds: ["pdf", "link"], limit: 120 });
  const categories = [...new Set(all.map((item) => item.category).filter(Boolean))] as string[];
  const items = libraryItems(student.id, {
    kinds: ["pdf", "link"],
    q: search || undefined,
    category: activeCategory || undefined,
  });

  return (
    <>
      <PageHeader
        eyebrow="Student & Parent Portal"
        title="Learning resources"
        description="Sheet music, theory notes and practice material assigned to your course."
      />

      <form
        method="get"
        className="mt-6 flex flex-wrap items-end gap-3 rounded-card border border-line bg-white p-4"
        role="search"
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
            Category
          </span>
          <select
            name="category"
            defaultValue={activeCategory}
            className="mt-1 block rounded-xl border border-line bg-white px-3 py-2 text-[0.875rem] text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          >
            <option value="">All categories</option>
            {categories.map((entry) => (
              <option key={entry} value={entry}>
                {entry}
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
        {(search || activeCategory) && (
          <Link
            href="/portal/student/resources"
            className="rounded-pill border border-line px-4 py-2 text-[0.875rem] font-semibold text-ink hover:border-brand"
          >
            Clear
          </Link>
        )}
      </form>

      <div className="mt-6">
        <Panel
          title="Resources"
          description={`${items.length} item${items.length === 1 ? "" : "s"} available to ${student.fullName}`}
        >
          {items.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon="resources"
                title={search || activeCategory ? "No resources match" : "No resources yet"}
                description={
                  search || activeCategory
                    ? "Try a different search term or category."
                    : "Notes, sheet music and links shared by your teacher appear here."
                }
              />
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {items.map((item) => {
                const available = Boolean(item.fileId || item.url);
                const href = item.fileId
                  ? `/api/portal/files/${item.fileId}${item.kind === "pdf" ? "?download=1" : ""}`
                  : item.url;
                return (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-start justify-between gap-3 px-5 py-4"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[0.9375rem] font-semibold text-ink">{item.title}</p>
                        <Badge tone={item.kind === "pdf" ? "peach" : "outline"}>
                          {item.kind === "pdf" ? "PDF" : "Link"}
                        </Badge>
                        {item.materialType && (
                          <Badge tone="outline">{materialLabel(item.materialType)}</Badge>
                        )}
                        {item.category && <Badge tone="peach">{item.category}</Badge>}
                      </div>
                      {item.description && (
                        <p className="mt-1 max-w-[70ch] text-[0.8125rem] leading-relaxed text-ink-muted">
                          {item.description}
                        </p>
                      )}
                      <p className="mt-1 text-[0.75rem] text-ink-muted">
                        {item.teacherName ?? "SriKeys Academy"} ·{" "}
                        {formatShortDate(item.createdAt)}
                        {item.level ? ` · ${item.level}` : ""}
                      </p>
                    </div>
                    {available ? (
                      <a
                        href={href ?? "#"}
                        {...(item.fileId
                          ? {}
                          : { target: "_blank", rel: "noopener noreferrer" })}
                        className="inline-flex flex-none rounded-pill bg-brand/10 px-3.5 py-1.5 text-[0.8125rem] font-semibold text-brand-deep hover:bg-brand/15"
                      >
                        {item.kind === "pdf" ? "Download" : "Open link"}
                      </a>
                    ) : (
                      <span className="inline-flex flex-none rounded-pill border border-line px-3.5 py-1.5 text-[0.8125rem] font-medium text-ink-muted">
                        Awaiting upload
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
