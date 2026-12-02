import { NextResponse } from "next/server";
import { requireAdminMutation } from "@/lib/admin/guard";
import { getAdminTeacher } from "@/lib/admin/accounts";
import {
  AdminActionError,
  resetAccountAccess,
  setAccountActive,
} from "@/lib/admin/provisioning";
import {
  invitationPageResponse,
  renderInvitationIssuedPage,
} from "@/lib/invitations/issued-page";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/portal/admin/teachers/[id]/access */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const guard = await requireAdminMutation(request);
  if ("response" in guard) return guard.response;

  const { id } = await params;
  const form = await request.formData();
  const action = String(form.get("action") ?? "");
  const mode = form.get("mode") === "email" ? "email" : "link";
  const redirect = (path: string) =>
    NextResponse.redirect(new URL(path, request.url), 303);

  const teacher = getAdminTeacher(id);
  if (!teacher) return redirect("/portal/admin/teachers?error=not_found");

  try {
    if (action === "deactivate" || action === "activate") {
      setAccountActive({
        actorUserId: guard.user.id,
        userId: teacher.userId,
        active: action === "activate",
      });
      return redirect(
        `/portal/admin/teachers/${id}?access=${action === "activate" ? "activated" : "deactivated"}`,
      );
    }

    if (action === "reset") {
      const issued = await resetAccountAccess({
        actorUserId: guard.user.id,
        userId: teacher.userId,
        mode,
      });
      if (mode === "link") {
        return invitationPageResponse(
          renderInvitationIssuedPage({
            title: "Reset link issued",
            summary: `A single-use password reset link for ${teacher.fullName} is below. Share it privately; it expires in one hour.`,
            invitations: issued,
            backHref: `/portal/admin/teachers/${id}`,
            backLabel: "Back to the teacher record",
          }),
        );
      }
      return redirect(`/portal/admin/teachers/${id}?reset=sent`);
    }

    return redirect(`/portal/admin/teachers/${id}?error=invalid_action`);
  } catch (error) {
    if (error instanceof AdminActionError) {
      return redirect(`/portal/admin/teachers/${id}?error=${error.code}`);
    }
    console.error(
      "[admin] teacher access change failed:",
      error instanceof Error ? error.name : "unknown error",
    );
    return redirect(`/portal/admin/teachers/${id}?error=server`);
  }
}
