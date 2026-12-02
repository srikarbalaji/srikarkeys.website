import { NextResponse } from "next/server";
import { createSession, hashPassword } from "@/lib/auth";
import { clientKey, isSameOrigin } from "@/lib/request";
import { checkAcceptanceRate } from "@/lib/invitations/rate-limit";
import { validateNewPassword } from "@/lib/invitations/password";
import {
  findInvitationByToken,
  InvitationError,
  acceptInvitation,
} from "@/lib/invitations/store";
import { looksLikeInvitationToken } from "@/lib/invitations/tokens";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const homeForRole: Record<string, string> = {
  student: "/portal/student",
  parent: "/portal/student",
  teacher: "/portal/teacher",
  admin: "/portal/admin",
};

/**
 * POST /api/auth/accept-invitation
 *
 * Consumes the one-time token, validates the password against the same shared
 * rules the form uses, then hashes and stores it. The invitation is re-checked
 * inside the write transaction, so a replayed link cannot create a second
 * session or reset anything twice.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  const redirect = (path: string) =>
    NextResponse.redirect(new URL(path, request.url), 303);

  const form = await request.formData();
  const token = String(form.get("token") ?? "");
  const password = String(form.get("password") ?? "");
  const confirmation = String(form.get("confirm") ?? "");

  if (!looksLikeInvitationToken(token)) {
    return redirect("/login?invite=invalid");
  }

  const rate = checkAcceptanceRate(clientKey(request));
  if (!rate.allowed) {
    return redirect(`/invite/${encodeURIComponent(token)}?error=rate`);
  }

  const invitation = findInvitationByToken(token);
  if (!invitation) {
    return redirect("/login?invite=invalid");
  }

  const check = validateNewPassword(password, confirmation, {
    email: invitation.userEmail,
    fullName: invitation.userName,
  });
  if (!check.ok) {
    return redirect(
      `/invite/${encodeURIComponent(token)}?error=${check.code}`,
    );
  }

  try {
    const result = acceptInvitation(token, hashPassword(password));
    await createSession(result.userId);
    return redirect(homeForRole[result.role] ?? "/portal");
  } catch (error) {
    if (error instanceof InvitationError) {
      return redirect(
        `/invite/${encodeURIComponent(token)}?error=${error.code}`,
      );
    }
    // Never expose internals to the visitor.
    console.error(
      "[invitation] acceptance failed:",
      error instanceof Error ? error.name : "unknown error",
    );
    return redirect("/login?invite=failed");
  }
}
