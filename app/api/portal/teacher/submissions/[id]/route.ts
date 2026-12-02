import { NextResponse } from "next/server";
import {
  requireTeacherMutation,
  safeTeacherReturn,
  withQuery,
} from "@/lib/portal/teacher-guard";
import { reviewSubmission } from "@/lib/portal/teacher-writes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/portal/teacher/submissions/[id]
 *
 * action=review  mark the submission completed with feedback
 * action=return  send it back to the student for rework
 *
 * The submission must belong to homework this teacher set and must currently
 * be waiting for review. Both are checked in SQL, not in the interface.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const guard = await requireTeacherMutation(request);
  if ("response" in guard) return guard.response;

  const { id } = await params;
  const form = await request.formData();
  const returnTo = safeTeacherReturn(
    form.get("return_to"),
    "/portal/teacher/homework-submissions",
  );
  const redirect = (path: string) =>
    NextResponse.redirect(new URL(path, request.url), 303);

  const result = reviewSubmission({
    actorUserId: guard.user.id,
    teacherId: guard.teacher.id,
    assignmentId: id,
    action: String(form.get("action") ?? ""),
    comment: String(form.get("comment") ?? ""),
  });

  if ("error" in result) {
    return redirect(withQuery(returnTo, "error", result.error));
  }

  return redirect(
    withQuery(returnTo, "reviewed", result.status === "completed" ? "1" : "returned"),
  );
}
