import type { Metadata } from "next";
import Link from "next/link";
import { requireAdminPortal } from "@/lib/auth";
import { libraryFormOptions } from "@/lib/admin/library";
import { adminErrorMessage } from "@/lib/admin/messages";
import { PageHeader } from "@/components/portal/Primitives";
import { AnnouncementEditor } from "@/components/admin/AnnouncementEditor";

export const metadata: Metadata = {
  title: "New announcement · Admin Portal",
  robots: { index: false, follow: false },
};

export default async function NewAnnouncementPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireAdminPortal();
  const { error } = await searchParams;
  const options = libraryFormOptions();

  return (
    <>
      <div className="mb-4 flex items-center gap-2 text-[0.8125rem] text-ink-muted">
        <Link href="/portal/admin/announcements" className="hover:text-ink">
          Announcements
        </Link>
        <span aria-hidden>/</span>
        <span className="text-ink">New announcement</span>
      </div>

      <PageHeader
        eyebrow="Communication"
        title="New announcement"
        description="Notices are delivered in-app to the accounts you choose. Parents receive them alongside the student they are linked to."
      />

      <AnnouncementEditor
        students={options.students}
        courses={options.courses}
        error={error ? adminErrorMessage(error) : undefined}
      />
    </>
  );
}
