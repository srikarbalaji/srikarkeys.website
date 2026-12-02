import { NextResponse } from "next/server";
import {
  requireTeacherMutation,
  safeTeacherReturn,
  withQuery,
} from "@/lib/portal/teacher-guard";
import { createHomework } from "@/lib/portal/teacher-writes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/portal/teacher/homework
 *
 * Creates homework for the teacher's own assigned students. Every student id
 * is verified against teacher_students before anything is written, so a
 * crafted request cannot assign work to another teacher's student.
 */
export async function POST(request: Request) {
  const guard = await requireTeacherMutation(request);
  if ("response" in guard) return guard.response;

  const form = await request.formData();
  const returnTo = safeTeacherReturn(
    form.get("return_to"),
    "/portal/teacher/homework/new",
  );
  const redirect = (path: string) =>
    NextResponse.redirect(new URL(path, request.url), 303);

  const files = form
    .getAll("files")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0);

  try {
    const result = await createHomework({
      actorUserId: guard.user.id,
      teacherId: guard.teacher.id,
      courseId: String(form.get("course_id") ?? ""),
      title: String(form.get("title") ?? ""),
      instructions: String(form.get("instructions") ?? ""),
      studentInstructions: String(form.get("student_instructions") ?? ""),
      category: String(form.get("category") ?? ""),
      issuedOn: String(form.get("issued_on") ?? ""),
      dueOn: String(form.get("due_on") ?? ""),
      studentIds: form.getAll("student_ids").map((value) => String(value)),
      files,
    });

    if ("error" in result) {
      return redirect(withQuery(returnTo, "error", result.error));
    }

    return redirect(
      withQuery(`/portal/teacher/homework/${result.homeworkId}`, "created", "1"),
    );
  } catch (error) {
    console.error(
      "[teacher] homework create failed:",
      error instanceof Error ? error.name : "unknown error",
    );
    return redirect(withQuery(returnTo, "error", "server"));
  }
}
