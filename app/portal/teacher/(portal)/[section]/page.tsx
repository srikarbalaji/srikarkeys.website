import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireTeacherPortal } from "@/lib/auth";
import { navItemFor, portalNames } from "@/lib/portal/nav";
import { EmptyState, PageHeader } from "@/components/portal/Primitives";
import { buttonClass } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "Portal section · SriKeys Academy",
  robots: { index: false, follow: false },
};

export default async function TeacherSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const { user } = await requireTeacherPortal();
  const item = navItemFor("teacher", user.role, section);
  if (!item) notFound();

  return (
    <>
      <PageHeader
        eyebrow={portalNames.teacher}
        title={item.label}
        description={item.summary}
      />
      <div className="mt-6">
        <EmptyState
          icon={item.icon}
          title={`${item.label} is being connected`}
          description="The navigation, page shell and teacher scoping for this section are in place. Its records and actions are added in the next build phase."
          action={
            <Link href="/portal/teacher" className={buttonClass("secondary", "sm")}>
              Back to dashboard
            </Link>
          }
        />
      </div>
    </>
  );
}
