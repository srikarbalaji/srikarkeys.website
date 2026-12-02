import { NextResponse } from "next/server";
import { run } from "@/lib/db";
import { isSameOrigin } from "@/lib/request";
import { requireMutationUser } from "@/lib/portal/guard";

/**
 * Marks one announcement as read for the signed-in user. The read is scoped to
 * the session user, and the announcement must be published and addressed to
 * that user's audience — otherwise nothing is written.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return new NextResponse("Forbidden", { status: 403 });
  }
  const guard = await requireMutationUser(request);
  if ("response" in guard) return guard.response;
  const { user } = guard;

  const form = await request.formData();
  const announcementId = String(form.get("announcement_id") ?? "");
  const returnTo = String(form.get("return_to") ?? "/portal/student/announcements");
  const safeReturn = returnTo.startsWith("/portal/student")
    ? returnTo
    : "/portal/student/announcements";

  if (!announcementId) {
    return NextResponse.redirect(new URL(safeReturn, request.url), 303);
  }

  const audience =
    user.role === "teacher"
      ? ["all", "teachers"]
      : user.role === "admin"
        ? ["all", "students", "parents", "teachers"]
        : ["all", "students", "parents"];
  const placeholders = audience.map(() => "?").join(", ");

  run(
    `INSERT INTO announcement_reads (announcement_id, user_id, read_at)
     SELECT a.id, ?, ?
       FROM announcements a
      WHERE a.id = ? AND a.status = 'published'
        AND a.audience IN (${placeholders})
     ON CONFLICT(announcement_id, user_id) DO NOTHING`,
    user.id,
    new Date().toISOString(),
    announcementId,
    ...audience,
  );

  return NextResponse.redirect(new URL(safeReturn, request.url), 303);
}
