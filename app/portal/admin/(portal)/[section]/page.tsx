import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdminPortal } from "@/lib/auth";
import { navItemFor, portalNames } from "@/lib/portal/nav";
import { EmptyState, PageHeader } from "@/components/portal/Primitives";
import { buttonClass } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "Admin section · SriKeys Academy",
  robots: { index: false, follow: false },
};

export default async function AdminSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const { user } = await requireAdminPortal();
  const item = navItemFor("admin", user.role, section);
  if (!item) notFound();

  return (
    <>
      <PageHeader
        eyebrow={portalNames.admin}
        title={item.label}
        description={item.summary}
      />
      <div className="mt-6">
        <EmptyState
          icon={item.icon}
          title={`${item.label} is being connected`}
          description="The admin navigation, page shell and access rules for this section are in place. Its management workflows are added in Phase 6."
          action={
            <Link href="/portal/admin" className={buttonClass("secondary", "sm")}>
              Back to dashboard
            </Link>
          }
        />
      </div>
    </>
  );
}
