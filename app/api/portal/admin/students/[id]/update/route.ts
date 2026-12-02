import { NextResponse } from "next/server";
import { requireAdminMutation } from "@/lib/admin/guard";
import { AdminActionError, updateStudentRecord } from "@/lib/admin/provisioning";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/portal/admin/students/[id]/update — edit record, course, teachers. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const guard = await requireAdminMutation(request);
  if ("response" in guard) return guard.response;

  const { id } = await params;
  const form = await request.formData();
  const redirect = (path: string) =>
    NextResponse.redirect(new URL(path, request.url), 303);

  try {
    updateStudentRecord({
      actorUserId: guard.user.id,
      studentId: id,
      fullName: String(form.get("full_name") ?? ""),
      dateOfBirth: String(form.get("date_of_birth") ?? ""),
      level: String(form.get("level") ?? ""),
      guardianName: String(form.get("guardian_name") ?? ""),
      contactEmail: String(form.get("contact_email") ?? ""),
      courseId: String(form.get("course_id") ?? "") || null,
      teacherIds: form.getAll("teacher_ids").map(String),
    });
    return redirect(`/portal/admin/students/${id}?saved=1`);
  } catch (error) {
    if (error instanceof AdminActionError) {
      return redirect(`/portal/admin/students/${id}?error=${error.code}`);
    }
    console.error(
      "[admin] student update failed:",
      error instanceof Error ? error.name : "unknown error",
    );
    return redirect(`/portal/admin/students/${id}?error=server`);
  }
}
