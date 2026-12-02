import type { Metadata } from "next";
import { requireStudentPortal, roleLabels } from "@/lib/auth";
import { PortalShell } from "@/components/portal/PortalShell";
import { syncNotifications } from "@/lib/portal/notifications";

export const metadata: Metadata = {
  title: "Student & Parent Portal · SriKeys Academy",
  robots: { index: false, follow: false },
};

export default async function StudentPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, students, student } = await requireStudentPortal();

  // Materialise notifications from real records. The insert is idempotent, so
  // navigating around the portal never duplicates or loses a notification.
  syncNotifications(
    user.id,
    user.role,
    students.map((item) => item.id),
  );

  return (
    <PortalShell
      portal="student"
      user={user}
      roleLabel={roleLabels[user.role]}
      students={students.map((item) => ({
        id: item.id,
        fullName: item.fullName,
        level: item.level,
      }))}
      selectedStudentId={student.id}
    >
      {children}
    </PortalShell>
  );
}
