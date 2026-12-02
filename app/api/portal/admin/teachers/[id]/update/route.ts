import { NextResponse } from "next/server";
import { requireAdminMutation } from "@/lib/admin/guard";
import { AdminActionError, updateTeacherRecord } from "@/lib/admin/provisioning";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/portal/admin/teachers/[id]/update — edit teacher details. */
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
    updateTeacherRecord({
      actorUserId: guard.user.id,
      teacherId: id,
      fullName: String(form.get("full_name") ?? ""),
      title: String(form.get("title") ?? ""),
      instruments: String(form.get("instruments") ?? ""),
      qualifications: String(form.get("qualifications") ?? ""),
      bio: String(form.get("bio") ?? ""),
    });
    return redirect(`/portal/admin/teachers/${id}?saved=1`);
  } catch (error) {
    if (error instanceof AdminActionError) {
      return redirect(`/portal/admin/teachers/${id}?error=${error.code}`);
    }
    console.error(
      "[admin] teacher update failed:",
      error instanceof Error ? error.name : "unknown error",
    );
    return redirect(`/portal/admin/teachers/${id}?error=server`);
  }
}
