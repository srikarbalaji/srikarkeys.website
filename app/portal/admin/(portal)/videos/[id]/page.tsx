import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdminPortal } from "@/lib/auth";
import { libraryFormOptions, libraryRow } from "@/lib/admin/library";
import { adminErrorMessage } from "@/lib/admin/messages";
import { PageHeader } from "@/components/portal/Primitives";
import { LibraryEditor } from "@/components/admin/LibraryEditor";

export const metadata: Metadata = {
  title: "Edit video · Admin Portal",
  robots: { index: false, follow: false },
};

const statusNotices: Record<string, string> = {
  publish: "The video is published to its audience.",
  unpublish: "The video is hidden from every portal again.",
  archive: "The video is archived and no longer served anywhere.",
  saved: "Your changes are saved.",
};

export default async function EditVideoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; saved?: string; updated?: string }>;
}) {
  await requireAdminPortal();
  const { id } = await params;
  const { error, saved, updated } = await searchParams;

  const row = libraryRow(id);
  if (!row || row.kind !== "video") notFound();

  const noticeKey = saved === "1" ? "saved" : updated ?? "";

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2 text-[0.8125rem] text-ink-muted">
        <Link href="/portal/admin/videos" className="hover:text-ink">
          Video Library
        </Link>
        <span aria-hidden>/</span>
        <span className="truncate text-ink">{row.title}</span>
      </div>

      <PageHeader
        eyebrow="Library"
        title={row.title}
        description="Edit the details, replace the file or link, and preview the exact result before publishing."
      />

      <LibraryEditor
        kind="video"
        row={row}
        options={libraryFormOptions()}
        notice={statusNotices[noticeKey]}
        error={error ? adminErrorMessage(error) : undefined}
      />
    </>
  );
}
