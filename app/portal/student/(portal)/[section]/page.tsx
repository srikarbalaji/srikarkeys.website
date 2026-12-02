import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStudentPortal } from "@/lib/auth";
import { navItemFor, portalNames } from "@/lib/portal/nav";
import { EmptyState, PageHeader } from "@/components/portal/Primitives";
import { buttonClass } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "Portal section · SriKeys Academy",
  robots: { index: false, follow: false },
};

/**
 * Section scaffold for the Student & Parent portal.
 *
 * Every sidebar destination resolves to a real page from Phase 3 onwards. Each
 * section replaces this scaffold with its own implementation in Phase 4.
 */
export default async function StudentSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const { user } = await requireStudentPortal();
  const item = navItemFor("student", user.role, section);
  if (!item) notFound();

  return (
    <>
      <PageHeader
        eyebrow={portalNames.student}
        title={item.label}
        description={item.summary}
      />
      <div className="mt-6">
        <EmptyState
          icon={item.icon}
          title={`${item.label} is being connected`}
          description="The navigation, page shell and permissions for this section are in place. Its records and actions are added in the next build phase — no placeholder data is shown here."
          action={
            <Link href="/portal/student" className={buttonClass("secondary", "sm")}>
              Back to dashboard
            </Link>
          }
        />
      </div>
    </>
  );
}
