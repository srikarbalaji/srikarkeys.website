import { NextResponse } from "next/server";
import { run } from "@/lib/db";
import { isSameOrigin } from "@/lib/request";
import { requireMutationUser } from "@/lib/portal/guard";
import { cleanProfileText, normalisePhone } from "@/lib/admin/profile";
import { recordAudit } from "@/lib/portal/audit";

/**
 * Updates the signed-in user's own name (administrators only), contact number
 * and notification preferences. Role, email and password are deliberately not
 * editable here; the name field is ignored for non-admins so their existing
 * profile pages keep their current behaviour.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return new NextResponse("Forbidden", { status: 403 });
  }
  const guard = await requireMutationUser(request);
  if ("response" in guard) return guard.response;
  const { user } = guard;

  const form = await request.formData();
  const requestedReturn = String(form.get("return_to") ?? "");
  const defaultReturn =
    user.role === "teacher"
      ? "/portal/teacher/profile"
      : user.role === "admin"
        ? "/portal/admin/profile"
        : "/portal/student/profile";
  const returnTo =
    requestedReturn.startsWith("/portal/") && !requestedReturn.startsWith("//")
      ? requestedReturn
      : defaultReturn;

  const redirectWith = (key: string) =>
    NextResponse.redirect(
      new URL(`${returnTo}${returnTo.includes("?") ? "&" : "?"}${key}`, request.url),
      303,
    );

  const phoneCheck = normalisePhone(form.get("phone"));
  if (!phoneCheck.ok) return redirectWith("error=invalid_phone");

  let fullName = user.fullName;
  if (user.role === "admin" && form.has("full_name")) {
    const candidate = cleanProfileText(form.get("full_name"), 120);
    if (candidate.length < 2) return redirectWith("error=invalid_name");
    fullName = candidate;
  }

  const emailPref = form.get("notification_email") === "on" ? 1 : 0;
  const inAppPref = form.get("notification_in_app") === "on" ? 1 : 0;
  const nameChanged = fullName !== user.fullName;

  run(
    `UPDATE users
        SET full_name = ?, phone = ?, notification_email = ?,
            notification_in_app = ?, updated_at = ?
      WHERE id = ?`,
    fullName,
    phoneCheck.phone,
    emailPref,
    inAppPref,
    new Date().toISOString(),
    user.id,
  );

  recordAudit({
    actorUserId: user.id,
    action: "profile.update",
    entity: "users",
    entityId: user.id,
    detail: nameChanged
      ? "name, contact and notification preferences"
      : "contact and notification preferences",
  });

  return redirectWith("saved=1");
}
