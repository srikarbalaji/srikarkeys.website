import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdminPortal } from "@/lib/auth";
import { announcementRow } from "@/lib/admin/announcements";
import { libraryFormOptions } from "@/lib/admin/library";
import { adminErrorMessage } from "@/lib/admin/messages";
import { PageHeader } from "@/components/portal/Primitives";
import { AnnouncementEditor } from "@/components/admin/AnnouncementEditor";

export const metadata: Metadata = {
  title: "Edit announcement · Admin Portal",
  robots: { index: false, follow: false },
};

const statusNotices: Record<string, string> = {
  publish: "The notice is published and every recipient has been alerted.",
  unpublish: "The notice is back in draft and its notifications are removed.",
  archive: "The notice is archived and its notifications are removed.",
  saved: "Your changes are saved.",
};

export default async function EditAnnouncementPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; saved?: string; updated?: string }>;
}) {
  await requireAdminPortal();
  const { id } = await params;
  const { error, saved, updated } = await searchParams;

  const row = announcementRow(id);
  if (!row) notFound();
  const options = libraryFormOptions();
  const noticeKey = saved === "1" ? "saved" : updated ?? "";

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2 text-[0.8125rem] text-ink-muted">
        <Link href="/portal/admin/announcements" className="hover:text-ink">
          Announcements
        </Link>
        <span aria-hidden>/</span>
        <span className="truncate text-ink">{row.title}</span>
      </div>

      <PageHeader
        eyebrow="Communication"
        title={row.title}
        description="Editing a published notice refreshes the same alert for its audience instead of sending a duplicate."
      />

      <AnnouncementEditor
        row={row}
        students={options.students}
        courses={options.courses}
        notice={statusNotices[noticeKey]}
        error={error ? adminErrorMessage(error) : undefined}
      />
    </>
  );
}
