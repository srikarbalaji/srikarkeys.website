import { NextResponse } from "next/server";
import { requireAdminMutation } from "@/lib/admin/guard";
import { AdminActionError, setTeacherStudents } from "@/lib/admin/provisioning";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/portal/admin/teachers/[id]/students — replace assigned students. */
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
    setTeacherStudents({
      actorUserId: guard.user.id,
      teacherId: id,
      studentIds: form.getAll("student_ids").map(String),
    });
    return redirect(`/portal/admin/teachers/${id}?assigned=1`);
  } catch (error) {
    if (error instanceof AdminActionError) {
      return redirect(`/portal/admin/teachers/${id}?error=${error.code}`);
    }
    console.error(
      "[admin] teacher assignment failed:",
      error instanceof Error ? error.name : "unknown error",
    );
    return redirect(`/portal/admin/teachers/${id}?error=server`);
  }
}
