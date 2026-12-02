import { NextResponse } from "next/server";
import { requireAdminMutation } from "@/lib/admin/guard";
import { getAdminStudent } from "@/lib/admin/accounts";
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

/**
 * POST /api/portal/admin/students/[id]/access — activate, deactivate or issue a
 * password reset link for a student's login.
 */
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

  const student = getAdminStudent(id);
  if (!student) return redirect("/portal/admin/students?error=not_found");

  try {
    if (action === "deactivate" || action === "activate") {
      setAccountActive({
        actorUserId: guard.user.id,
        userId: student.userId,
        active: action === "activate",
      });
      return redirect(
        `/portal/admin/students/${id}?access=${action === "activate" ? "activated" : "deactivated"}`,
      );
    }

    if (action === "reset") {
      const issued = await resetAccountAccess({
        actorUserId: guard.user.id,
        userId: student.userId,
        mode,
      });
      if (mode === "link") {
        return invitationPageResponse(
          renderInvitationIssuedPage({
            title: "Reset link issued",
            summary: `A single-use password reset link for ${student.fullName} is below. Share it privately; it expires in one hour.`,
            invitations: issued,
            backHref: `/portal/admin/students/${id}`,
            backLabel: "Back to the student record",
          }),
        );
      }
      return redirect(`/portal/admin/students/${id}?reset=sent`);
    }

    return redirect(`/portal/admin/students/${id}?error=invalid_action`);
  } catch (error) {
    if (error instanceof AdminActionError) {
      return redirect(`/portal/admin/students/${id}?error=${error.code}`);
    }
    console.error(
      "[admin] student access change failed:",
      error instanceof Error ? error.name : "unknown error",
    );
    return redirect(`/portal/admin/students/${id}?error=server`);
  }
}
