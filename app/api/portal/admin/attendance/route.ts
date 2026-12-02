import { NextResponse } from "next/server";
import { requireAdminMutation } from "@/lib/admin/guard";
import { markAttendanceAsAdmin } from "@/lib/admin/attendance";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BASE = "/portal/admin/attendance";

/**
 * POST /api/portal/admin/attendance
 *
 * Marks or corrects attendance for a class in the academy.
 *
 * Admin-only, same-origin and parameterised. The attendance row keeps the
 * same shape the Teacher Portal writes, and every change is recorded in the
 * audit log with the previous status.
 */
export async function POST(request: Request) {
  const guard = await requireAdminMutation(request);
  if ("response" in guard) return guard.response;

  const form = await request.formData();
  const sessionId = String(form.get("session_id") ?? "").trim();
  const requested = String(form.get("return_to") ?? "");
  const returnTo =
    requested.startsWith(BASE) && !requested.startsWith("//")
      ? requested
      : sessionId
        ? `${BASE}/${sessionId}`
        : BASE;

  if (!sessionId) {
    return NextResponse.redirect(
      new URL(`${BASE}?error=not_found`, request.url),
      303,
    );
  }

  const result = markAttendanceAsAdmin({
    actorUserId: guard.user.id,
    sessionId,
    status: String(form.get("status") ?? ""),
    note: String(form.get("note") ?? ""),
  });

  if (!result.ok) {
    return NextResponse.redirect(
      new URL(`${returnTo}?error=${result.error}`, request.url),
      303,
    );
  }

  return NextResponse.redirect(
    new URL(`${returnTo}?saved=${result.corrected ? "corrected" : "marked"}`, request.url),
    303,
  );
}
