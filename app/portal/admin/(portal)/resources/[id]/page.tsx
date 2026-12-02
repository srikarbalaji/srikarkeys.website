import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdminPortal } from "@/lib/auth";
import { libraryFormOptions, libraryRow } from "@/lib/admin/library";
import { adminErrorMessage } from "@/lib/admin/messages";
import { PageHeader } from "@/components/portal/Primitives";
import { LibraryEditor } from "@/components/admin/LibraryEditor";

export const metadata: Metadata = {
  title: "Edit resource · Admin Portal",
  robots: { index: false, follow: false },
};

const statusNotices: Record<string, string> = {
  publish: "The resource is published to its audience.",
  unpublish: "The resource is hidden from every portal again.",
  archive: "The resource is archived and no longer served anywhere.",
  saved: "Your changes are saved.",
};

export default async function EditResourcePage({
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
  if (!row || (row.kind !== "pdf" && row.kind !== "link")) notFound();

  const noticeKey = saved === "1" ? "saved" : updated ?? "";

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2 text-[0.8125rem] text-ink-muted">
        <Link href="/portal/admin/resources" className="hover:text-ink">
          Learning Resources
        </Link>
        <span aria-hidden>/</span>
        <span className="truncate text-ink">{row.title}</span>
      </div>

      <PageHeader
        eyebrow="Library"
        title={row.title}
        description="Edit the details, replace the file, and preview it before publishing."
      />

      <LibraryEditor
        kind={row.kind === "link" ? "link" : "pdf"}
        row={row}
        options={libraryFormOptions()}
        notice={statusNotices[noticeKey]}
        error={error ? adminErrorMessage(error) : undefined}
      />
    </>
  );
}
