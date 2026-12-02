import type { Metadata } from "next";
import Link from "next/link";
import { requireStudentPortal } from "@/lib/auth";
import { EmptyState, PageHeader, Panel } from "@/components/portal/Primitives";
import { Badge } from "@/components/ui/Badge";
import { formatShortDate } from "@/lib/format";
import { libraryItems } from "@/lib/portal/student-data";

export const metadata: Metadata = {
  title: "Video library · Student & Parent Portal",
  robots: { index: false, follow: false },
};

export default async function VideosPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const { student } = await requireStudentPortal();
  const { q, category } = await searchParams;
  const search = (q ?? "").trim();
  const activeCategory = (category ?? "").trim();

  // Category options come from the same visibility rule as the list itself.
  const all = libraryItems(student.id, { kinds: ["video"], limit: 120 });
  const categories = [...new Set(all.map((item) => item.category).filter(Boolean))] as string[];
  const items = libraryItems(student.id, {
    kinds: ["video"],
    q: search || undefined,
    category: activeCategory || undefined,
  });

  return (
    <>
      <PageHeader
        eyebrow="Student & Parent Portal"
        title="Video library"
        description="Lesson recordings, demonstrations and practice videos your teachers have shared with you."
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
            href="/portal/student/videos"
            className="rounded-pill border border-line px-4 py-2 text-[0.875rem] font-semibold text-ink hover:border-brand"
          >
            Clear
          </Link>
        )}
      </form>

      <div className="mt-6">
        <Panel
          title="Videos"
          description={`${items.length} video${items.length === 1 ? "" : "s"} shared with ${student.fullName}`}
        >
          {items.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon="video"
                title={search || activeCategory ? "No videos match" : "No videos yet"}
                description={
                  search || activeCategory
                    ? "Try a different search term or category."
                    : "When your teacher shares a recording or demonstration, it appears here."
                }
              />
            </div>
          ) : (
            <ul className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/portal/student/videos/${item.id}`}
                    className="flex h-full flex-col gap-2 rounded-card border border-line bg-white p-4 transition-colors hover:border-brand/40"
                  >
                    {item.thumbnailFileId && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={`/api/portal/files/${item.thumbnailFileId}`}
                        alt=""
                        className="mb-1 aspect-video w-full rounded-xl border border-line object-cover"
                      />
                    )}
                    <span className="flex items-center justify-between gap-2">
                      <Badge tone={item.fileId || item.videoProvider ? "leaf" : "outline"}>
                        {item.fileId
                          ? "Ready to watch"
                          : item.videoProvider
                            ? "Hosted video"
                            : "Awaiting upload"}
                      </Badge>
                      {item.category && <Badge tone="peach">{item.category}</Badge>}
                    </span>
                    <span className="font-display text-[1.0625rem] font-semibold leading-snug text-ink">
                      {item.title}
                    </span>
                    {item.description && (
                      <span className="line-clamp-2 text-[0.8125rem] leading-relaxed text-ink-muted">
                        {item.description}
                      </span>
                    )}
                    <span className="mt-auto text-[0.75rem] text-ink-muted">
                      {item.teacherName ?? "SriKeys Academy"} ·{" "}
                      {formatShortDate(item.createdAt)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
