import { NextResponse } from "next/server";
import { requireAdminMutation } from "@/lib/admin/guard";
import { cancelSession, restoreSession, saveSession } from "@/lib/admin/classes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BASE = "/portal/admin/classes";

function redirect(path: string, request: Request) {
  return NextResponse.redirect(new URL(path, request.url), 303);
}

/**
 * POST /api/portal/admin/classes
 *
 * action=save     create or update a class session
 * action=cancel   cancel a scheduled class, with a reason
 * action=restore  put a cancelled class back on the timetable
 *
 * Admin-only, same-origin, parameterised. Attendance rows are never touched.
 */
export async function POST(request: Request) {
  const guard = await requireAdminMutation(request);
  if ("response" in guard) return guard.response;

  const form = await request.formData();
  const action = String(form.get("action") ?? "save");
  const id = String(form.get("id") ?? "").trim();
  const requested = String(form.get("return_to") ?? "");
  const returnTo =
    requested.startsWith(BASE) && !requested.startsWith("//")
      ? requested
      : id
        ? `${BASE}/${id}`
        : BASE;

  if (action === "save") {
    const result = saveSession({
      actorUserId: guard.user.id,
      sessionId: id || undefined,
      form,
    });
    if (!result.ok) {
      return redirect(`${returnTo}?error=${result.error}`, request);
    }
    return redirect(
      id ? `${BASE}/${result.id}?saved=1` : `${BASE}?created=1`,
      request,
    );
  }

  if (action === "cancel") {
    if (!id) return redirect(`${BASE}?error=not_found`, request);
    const result = cancelSession({
      actorUserId: guard.user.id,
      sessionId: id,
      reason: form.get("reason"),
    });
    if (!result.ok) {
      return redirect(`${BASE}/${id}?error=${result.error}`, request);
    }
    return redirect(`${BASE}/${id}?cancelled=1`, request);
  }

  if (action === "restore") {
    if (!id) return redirect(`${BASE}?error=not_found`, request);
    const result = restoreSession({
      actorUserId: guard.user.id,
      sessionId: id,
    });
    if (!result.ok) {
      return redirect(`${BASE}/${id}?error=${result.error}`, request);
    }
    return redirect(`${BASE}/${id}?restored=1`, request);
  }

  return redirect(`${returnTo}?error=invalid_action`, request);
}
