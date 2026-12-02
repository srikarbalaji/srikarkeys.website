import { NextResponse } from "next/server";
import {
  requireTeacherMutation,
  safeTeacherReturn,
  withQuery,
} from "@/lib/portal/teacher-guard";
import { markAttendance } from "@/lib/portal/teacher-writes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/portal/teacher/attendance
 *
 * Marks or corrects attendance for a class on this teacher's timetable. The
 * class, its student and the teacher's assignment are all re-checked on the
 * server; a session id belonging to another teacher never resolves.
 */
export async function POST(request: Request) {
  const guard = await requireTeacherMutation(request);
  if ("response" in guard) return guard.response;

  const form = await request.formData();
  const returnTo = safeTeacherReturn(
    form.get("return_to"),
    "/portal/teacher/attendance",
  );
  const redirect = (path: string) =>
    NextResponse.redirect(new URL(path, request.url), 303);

  const result = markAttendance({
    actorUserId: guard.user.id,
    teacherId: guard.teacher.id,
    sessionId: String(form.get("session_id") ?? ""),
    status: String(form.get("status") ?? ""),
    note: String(form.get("note") ?? "").trim().slice(0, 600),
  });

  if ("error" in result) {
    return redirect(withQuery(returnTo, "error", result.error));
  }

  return redirect(
    withQuery(returnTo, "saved", result.corrected ? "corrected" : "marked"),
  );
}
