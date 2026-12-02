import type { Metadata } from "next";
import { requireTeacherPortal, roleLabels } from "@/lib/auth";
import { PortalShell } from "@/components/portal/PortalShell";

export const metadata: Metadata = {
  title: "Teacher Portal · SriKeys Academy",
  robots: { index: false, follow: false },
};

export default async function TeacherPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = await requireTeacherPortal();

  return (
    <PortalShell
      portal="teacher"
      user={user}
      roleLabel={roleLabels[user.role]}
    >
      {children}
    </PortalShell>
  );
}
