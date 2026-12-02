import type { Metadata } from "next";
import Link from "next/link";
import { requireAdminPortal } from "@/lib/auth";
import { classFormOptions } from "@/lib/admin/classes";
import { adminErrorMessage } from "@/lib/admin/messages";
import { PageHeader } from "@/components/portal/Primitives";
import { ClassEditor } from "@/components/admin/ClassEditor";

export const metadata: Metadata = {
  title: "New class · Admin Portal",
  robots: { index: false, follow: false },
};

export default async function NewClassPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireAdminPortal();
  const { error } = await searchParams;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2 text-[0.8125rem] text-ink-muted">
        <Link href="/portal/admin/classes" className="hover:text-ink">
          Classes
        </Link>
        <span aria-hidden>/</span>
        <span className="text-ink">New class</span>
      </div>

      <PageHeader
        eyebrow="Teaching"
        title="Schedule a class"
        description="The student must already be enrolled in the course, and the teacher must be assigned to that student. Overlapping classes are rejected."
      />

      <div className="mt-6">
        <ClassEditor
          options={classFormOptions()}
          locked={false}
          error={error ? adminErrorMessage(error) : undefined}
        />
      </div>
    </>
  );
}
