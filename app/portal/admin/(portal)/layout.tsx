import type { Metadata } from "next";
import { requireAdminPortal, roleLabels } from "@/lib/auth";
import { PortalShell } from "@/components/portal/PortalShell";

export const metadata: Metadata = {
  title: "Admin Portal · SriKeys Academy",
  robots: { index: false, follow: false },
};

export default async function AdminPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = await requireAdminPortal();

  return (
    <PortalShell portal="admin" user={user} roleLabel={roleLabels[user.role]}>
      {children}
    </PortalShell>
  );
}
