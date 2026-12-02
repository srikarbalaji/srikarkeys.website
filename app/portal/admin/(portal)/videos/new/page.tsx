import type { Metadata } from "next";
import Link from "next/link";
import { requireAdminPortal } from "@/lib/auth";
import { libraryFormOptions } from "@/lib/admin/library";
import { adminErrorMessage } from "@/lib/admin/messages";
import { PageHeader } from "@/components/portal/Primitives";
import { LibraryEditor } from "@/components/admin/LibraryEditor";

export const metadata: Metadata = {
  title: "Add video · Admin Portal",
  robots: { index: false, follow: false },
};

export default async function NewVideoPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireAdminPortal();
  const { error } = await searchParams;

  return (
    <>
      <div className="mb-4 flex items-center gap-2 text-[0.8125rem] text-ink-muted">
        <Link href="/portal/admin/videos" className="hover:text-ink">
          Video Library
        </Link>
        <span aria-hidden>/</span>
        <span className="text-ink">New video</span>
      </div>

      <PageHeader
        eyebrow="Library"
        title="Add a video"
        description="Upload a recording or add a YouTube, Vimeo or direct video link. Save it as a draft first if you want to review it before publishing."
      />

      <LibraryEditor
        kind="video"
        options={libraryFormOptions()}
        error={error ? adminErrorMessage(error) : undefined}
      />
    </>
  );
}
