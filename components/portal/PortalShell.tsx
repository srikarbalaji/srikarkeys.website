import type { ReactNode } from "react";
import { PortalChrome } from "./PortalChrome";
import { portalBase, portalNav, type PortalKey } from "@/lib/portal/nav";
import { unreadAnnouncementCount } from "@/lib/portal/overview";
import type { Role } from "@/lib/auth";

/**
 * Server wrapper for the portal chrome.
 *
 * Resolves the role-specific navigation and the real unread announcement count
 * once per page render, then hands serialisable props to the client chrome.
 */
export function PortalShell({
  portal,
  user,
  roleLabel,
  students,
  selectedStudentId,
  children,
}: {
  portal: PortalKey;
  user: { id: string; fullName: string; email: string; role: Role };
  roleLabel: string;
  students?: { id: string; fullName: string; level: string }[];
  selectedStudentId?: string;
  children: ReactNode;
}) {
  const base = portalBase[portal];

  return (
    <PortalChrome
      portal={portal}
      userName={user.fullName}
      userEmail={user.email}
      roleLabel={roleLabel}
      groups={portalNav(portal, user.role)}
      notificationCount={unreadAnnouncementCount(user.role, user.id)}
      announceHref={`${base}/announcements`}
      profileHref={`${base}/profile`}
      students={students}
      selectedStudentId={selectedStudentId}
    >
      {children}
    </PortalChrome>
  );
}
