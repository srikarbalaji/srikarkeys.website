import type { Metadata } from "next";
import Link from "next/link";
import { requireAdminPortal } from "@/lib/auth";
import { courseLevelOptions } from "@/lib/admin/courses";
import { adminErrorMessage } from "@/lib/admin/messages";
import { PageHeader } from "@/components/portal/Primitives";
import { CourseEditor } from "@/components/admin/CourseEditor";

export const metadata: Metadata = {
  title: "New course · Admin Portal",
  robots: { index: false, follow: false },
};

export default async function NewCoursePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireAdminPortal();
  const { error } = await searchParams;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2 text-[0.8125rem] text-ink-muted">
        <Link href="/portal/admin/courses" className="hover:text-ink">
          Courses
        </Link>
        <span aria-hidden>/</span>
        <span className="text-ink">New course</span>
      </div>

      <PageHeader
        eyebrow="Library"
        title="Add a course"
        description="Courses describe what the academy teaches. Students are enrolled from their own record after the course exists."
      />

      <div className="mt-6">
        <CourseEditor
          levels={courseLevelOptions()}
          error={error ? adminErrorMessage(error) : undefined}
        />
      </div>
    </>
  );
}
