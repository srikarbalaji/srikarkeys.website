import { NextResponse } from "next/server";
import { createSession, getSessionUser, hashPassword, verifyPassword } from "@/lib/auth";
import { one, run } from "@/lib/db";
import { isSameOrigin } from "@/lib/request";
import { validateNewPassword } from "@/lib/invitations/password";
import { recordAudit } from "@/lib/portal/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Only same-site portal paths are accepted as a return destination. */
function safeReturn(value: unknown): string {
  const path = String(value ?? "");
  if (!path.startsWith("/portal/") || path.startsWith("//")) {
    return "/portal";
  }
  return path;
}

function withQuery(path: string, key: string, value: string): string {
  const separator = path.includes("?") ? "&" : "?";
  return `${path}${separator}${key}=${encodeURIComponent(value)}`;
}

/**
 * POST /api/portal/password — change your own password.
 *
 * Requires the current password, uses the shared password rules and the same
 * scrypt hashing as everywhere else, then destroys every existing session for
 * the account before issuing a fresh one — so a stolen session elsewhere ends.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  const user = await getSessionUser();
  const redirect = (path: string) =>
    NextResponse.redirect(new URL(path, request.url), 303);

  const form = await request.formData();
  const returnTo = safeReturn(form.get("return_to"));

  if (!user) return redirect("/login");

  const current = String(form.get("current_password") ?? "");
  const next = String(form.get("new_password") ?? "");
  const confirmation = String(form.get("confirm") ?? "");

  const row = one<{ password_hash: string }>(
    "SELECT password_hash FROM users WHERE id = ?",
    user.id,
  );
  if (!row || !verifyPassword(current, row.password_hash)) {
    return redirect(withQuery(returnTo, "error", "current"));
  }

  const check = validateNewPassword(next, confirmation, {
    email: user.email,
    fullName: user.fullName,
  });
  if (!check.ok) {
    return redirect(withQuery(returnTo, "error", check.code));
  }
  if (current === next) {
    return redirect(withQuery(returnTo, "error", "unchanged"));
  }

  run(
    "UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?",
    hashPassword(next),
    new Date().toISOString(),
    user.id,
  );
  run("DELETE FROM sessions WHERE user_id = ?", user.id);
  await createSession(user.id);

  recordAudit({
    actorUserId: user.id,
    action: "account.password_change",
    entity: "users",
    entityId: user.id,
    detail: "password changed, other sessions cleared",
  });

  return redirect(withQuery(returnTo, "password", "1"));
}
