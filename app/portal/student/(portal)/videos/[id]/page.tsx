import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStudentPortal } from "@/lib/auth";
import { Alert, PageHeader } from "@/components/portal/Primitives";
import { Badge } from "@/components/ui/Badge";
import { LibraryMedia } from "@/components/portal/LibraryMedia";
import { formatShortDate } from "@/lib/format";
import { libraryItem } from "@/lib/portal/student-data";

export const metadata: Metadata = {
  title: "Video · Student & Parent Portal",
  robots: { index: false, follow: false },
};

export default async function VideoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { students } = await requireStudentPortal();
  const { id } = await params;

  const match = students
    .map((child) => ({ child, item: libraryItem(child.id, id) }))
    .find((entry) => entry.item);
  if (!match?.item) notFound();

  const { child, item } = match;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2 text-[0.8125rem] text-ink-muted">
        <Link href="/portal/student/videos" className="hover:text-ink">
          Video library
        </Link>
        <span aria-hidden>/</span>
        <span className="text-ink">{item.title}</span>
      </div>

      <PageHeader
        title={item.title}
        description={
          item.description ??
          `Shared by ${item.teacherName ?? "SriKeys Academy"} for ${child.fullName}.`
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
          Shared {formatShortDate(item.createdAt)} · {item.teacherName ?? "SriKeys Academy"}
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
              Open host link
            </a>
          )}
        </div>
      </div>

      <div className="mt-6">
        <Alert tone="info">
          Videos are for your own practice and are shared privately with{" "}
          {child.fullName}. Please do not redistribute them.
        </Alert>
      </div>
    </>
  );
}
