import { NextResponse } from "next/server";
import { requireAdminMutation } from "@/lib/admin/guard";
import { AdminActionError, reissueInvitation } from "@/lib/admin/provisioning";
import { revokeInvitation } from "@/lib/invitations/store";
import {
  invitationPageResponse,
  renderInvitationIssuedPage,
} from "@/lib/invitations/issued-page";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Only same-site admin paths are accepted as a return destination. */
function safeReturn(value: unknown): string {
  const path = String(value ?? "");
  if (!path.startsWith("/portal/admin") || path.startsWith("//")) {
    return "/portal/admin/invitations";
  }
  return path;
}

function withQuery(path: string, key: string, value: string): string {
  const separator = path.includes("?") ? "&" : "?";
  return `${path}${separator}${key}=${encodeURIComponent(value)}`;
}

/**
 * POST /api/portal/admin/invitations/[id]
 *
 * action=link   — issue a fresh link (supersedes the previous one) and show it once
 * action=email  — issue a fresh link and email it to the invitation address
 * action=revoke — permanently revoke a pending invitation
 *
 * A new link is always generated because only token hashes are stored: the
 * previous link stops working the moment a replacement is issued.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const guard = await requireAdminMutation(request);
  if ("response" in guard) return guard.response;

  const { id } = await params;
  const form = await request.formData();
  const action = String(form.get("action") ?? "");
  const returnTo = safeReturn(form.get("return_to"));
  const redirect = (path: string) =>
    NextResponse.redirect(new URL(path, request.url), 303);

  try {
    if (action === "revoke") {
      const revoked = revokeInvitation(id, guard.user.id);
      if (!revoked) return redirect(withQuery(returnTo, "error", "not_reissuable"));
      return redirect(withQuery(returnTo, "revoked", "1"));
    }

    const mode = action === "email" ? "email" : "link";
    const issued = await reissueInvitation({
      actorUserId: guard.user.id,
      invitationId: id,
      mode,
    });

    if (mode === "link" || issued.every((entry) => entry.delivery !== "sent")) {
      return invitationPageResponse(
        renderInvitationIssuedPage({
          title: "New invitation link issued",
          summary:
            "The previous link no longer works. Share this new single-use link privately. Account links expire after seven days; reset links after one hour.",
          invitations: issued,
          backHref: returnTo,
          backLabel: "Back",
        }),
      );
    }

    return redirect(withQuery(returnTo, "mail", issued[0]?.delivery ?? "failed"));
  } catch (error) {
    if (error instanceof AdminActionError) {
      return redirect(withQuery(returnTo, "error", error.code));
    }
    console.error(
      "[admin] invitation action failed:",
      error instanceof Error ? error.name : "unknown error",
    );
    return redirect(withQuery(returnTo, "error", "server"));
  }
}
