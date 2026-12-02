import type { Metadata } from "next";
import Link from "next/link";
import { requireAdminPortal } from "@/lib/auth";
import { libraryFormOptions } from "@/lib/admin/library";
import { adminErrorMessage } from "@/lib/admin/messages";
import { PageHeader } from "@/components/portal/Primitives";
import { LibraryEditor } from "@/components/admin/LibraryEditor";

export const metadata: Metadata = {
  title: "Add resource · Admin Portal",
  robots: { index: false, follow: false },
};

export default async function NewResourcePage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string; error?: string }>;
}) {
  await requireAdminPortal();
  const { kind, error } = await searchParams;
  const resourceKind = kind === "link" ? "link" : "pdf";

  return (
    <>
      <div className="mb-4 flex items-center gap-2 text-[0.8125rem] text-ink-muted">
        <Link href="/portal/admin/resources" className="hover:text-ink">
          Learning Resources
        </Link>
        <span aria-hidden>/</span>
        <span className="text-ink">New {resourceKind === "link" ? "link" : "document"}</span>
      </div>

      <PageHeader
        eyebrow="Library"
        title={resourceKind === "link" ? "Add a reference link" : "Upload a document"}
        description={
          resourceKind === "link"
            ? "Link to an external reference. Only the address is shown; the page is never embedded."
            : "Upload a PDF worksheet, practice sheet, theory note or exam preparation document. Save as a draft to review it first."
        }
      />

      <LibraryEditor
        kind={resourceKind}
        options={libraryFormOptions()}
        error={error ? adminErrorMessage(error) : undefined}
      />
    </>
  );
}
