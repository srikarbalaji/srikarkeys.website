import { NextResponse } from "next/server";
import { requireAdminMutation } from "@/lib/admin/guard";
import {
  AdminActionError,
  createTeacherAccount,
} from "@/lib/admin/provisioning";
import {
  invitationPageResponse,
  renderInvitationIssuedPage,
} from "@/lib/invitations/issued-page";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/portal/admin/teachers — create a teacher account. */
export async function POST(request: Request) {
  const guard = await requireAdminMutation(request);
  if ("response" in guard) return guard.response;

  const form = await request.formData();
  const mode = form.get("mode") === "email" ? "email" : "link";
  const redirect = (path: string) =>
    NextResponse.redirect(new URL(path, request.url), 303);

  const fullName = String(form.get("full_name") ?? "").trim();

  try {
    const result = await createTeacherAccount({
      actorUserId: guard.user.id,
      fullName,
      email: String(form.get("email") ?? ""),
      title: String(form.get("title") ?? ""),
      instruments: String(form.get("instruments") ?? ""),
      qualifications: String(form.get("qualifications") ?? ""),
      mode,
    });

    const needsManualLink = result.invitations.some(
      (invitation) => invitation.delivery !== "sent",
    );

    if (mode === "link" || needsManualLink) {
      return invitationPageResponse(
        renderInvitationIssuedPage({
          title: "Teacher account created",
          summary: `${fullName} has a new teaching account and invitation. The link below is shown once.`,
          invitations: result.invitations,
          backHref: `/portal/admin/teachers/${result.teacherId}`,
          backLabel: "Open the teacher record",
        }),
      );
    }

    return redirect(
      `/portal/admin/teachers/${result.teacherId}?created=1`,
    );
  } catch (error) {
    if (error instanceof AdminActionError) {
      return redirect(`/portal/admin/teachers/new?error=${error.code}`);
    }
    console.error(
      "[admin] teacher creation failed:",
      error instanceof Error ? error.name : "unknown error",
    );
    return redirect("/portal/admin/teachers/new?error=server");
  }
}
