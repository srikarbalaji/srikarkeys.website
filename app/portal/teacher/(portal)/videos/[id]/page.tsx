import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireTeacherPortal } from "@/lib/auth";
import { teacherLibraryItem } from "@/lib/portal/teacher-library";
import { PageHeader } from "@/components/portal/Primitives";
import { Badge } from "@/components/ui/Badge";
import { LibraryMedia } from "@/components/portal/LibraryMedia";
import { formatShortDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Video · Teacher Portal",
  robots: { index: false, follow: false },
};

export default async function TeacherVideoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { teacher } = await requireTeacherPortal();
  const { id } = await params;
  const item = teacherLibraryItem(teacher.id, id);
  if (!item || item.kind !== "video") notFound();

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2 text-[0.8125rem] text-ink-muted">
        <Link href="/portal/teacher/videos" className="hover:text-ink">
          Video Library
        </Link>
        <span aria-hidden>/</span>
        <span className="text-ink">{item.title}</span>
      </div>

      <PageHeader
        title={item.title}
        description={
          item.description ??
          "Shared with your students. Play it here before a lesson or assign it alongside homework."
        }
        actions={
          <div className="flex flex-wrap gap-2">
            {item.category && <Badge tone="peach">{item.category}</Badge>}
            {item.level && <Badge tone="outline">{item.level}</Badge>}
            {item.instrument && <Badge tone="outline">{item.instrument}</Badge>}
          </div>
        }
      />

      <div className="mt-6 overflow-hidden rounded-card border border-line bg-ink">
        <LibraryMedia item={item} />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[0.8125rem] text-ink-muted">
          {item.courseTitle ?? "Academy-wide"} · added {formatShortDate(item.createdAt)}
        </p>
        <div className="flex flex-wrap gap-2">
          {item.fileId && (
            <a
              href={`/api/portal/files/${item.fileId}?download=1`}
              className="rounded-pill border border-line bg-white px-4 py-2 text-[0.8125rem] font-semibold text-ink hover:border-brand"
            >
              Download video
            </a>
          )}
          {item.url && !item.fileId && (
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-pill border border-line bg-white px-4 py-2 text-[0.8125rem] font-semibold text-ink hover:border-brand"
            >
              Open source
            </a>
          )}
        </div>
      </div>
    </>
  );
}
