import { NextResponse } from "next/server";
import {
  requireTeacherMutation,
  safeTeacherReturn,
  withQuery,
} from "@/lib/portal/teacher-guard";
import { createObservation } from "@/lib/portal/teacher-writes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/portal/teacher/observations
 *
 * Records a progress observation for an assigned student. `visibility` is
 * enforced here: a private note is stored as private and is never returned by
 * the student/parent queries, which filter on visibility = 'shared'.
 */
export async function POST(request: Request) {
  const guard = await requireTeacherMutation(request);
  if ("response" in guard) return guard.response;

  const form = await request.formData();
  const studentId = String(form.get("student_id") ?? "");
  const returnTo = safeTeacherReturn(
    form.get("return_to"),
    `/portal/teacher/students/${studentId}/observations`,
  );
  const redirect = (path: string) =>
    NextResponse.redirect(new URL(path, request.url), 303);

  const result = createObservation({
    actorUserId: guard.user.id,
    teacherId: guard.teacher.id,
    studentId,
    observedOn: String(form.get("observed_on") ?? ""),
    category: String(form.get("category") ?? ""),
    body: String(form.get("body") ?? ""),
    visibility: String(form.get("visibility") ?? ""),
  });

  if ("error" in result) {
    return redirect(withQuery(returnTo, "error", result.error));
  }

  return redirect(
    withQuery(returnTo, "saved", result.shared ? "shared" : "internal"),
  );
}
