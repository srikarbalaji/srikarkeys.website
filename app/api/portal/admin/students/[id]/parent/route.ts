import { NextResponse } from "next/server";
import { requireAdminMutation } from "@/lib/admin/guard";
import {
  AdminActionError,
  linkParentToStudent,
  unlinkParent,
} from "@/lib/admin/provisioning";
import {
  invitationPageResponse,
  renderInvitationIssuedPage,
} from "@/lib/invitations/issued-page";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/portal/admin/students/[id]/parent
 *
 * action=link  — link an existing parent account, or create and invite one
 * action=unlink — remove the student_parents row (the account and its records
 *                 are preserved)
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const guard = await requireAdminMutation(request);
  if ("response" in guard) return guard.response;

  const { id } = await params;
  const form = await request.formData();
  const action = String(form.get("action") ?? "link");
  const mode = form.get("mode") === "email" ? "email" : "link";
  const redirect = (path: string) =>
    NextResponse.redirect(new URL(path, request.url), 303);

  try {
    if (action === "unlink") {
      const parentUserId = String(form.get("parent_user_id") ?? "");
      if (!parentUserId) return redirect(`/portal/admin/students/${id}?error=not_found`);
      unlinkParent({ actorUserId: guard.user.id, studentId: id, parentUserId });
      return redirect(`/portal/admin/students/${id}?parent=unlinked`);
    }

    const result = await linkParentToStudent({
      actorUserId: guard.user.id,
      studentId: id,
      parentEmail: String(form.get("parent_email") ?? ""),
      guardianName: String(form.get("guardian_name") ?? ""),
      mode,
    });

    const needsManualLink = result.invitations.some(
      (invitation) => invitation.delivery !== "sent",
    );

    if (result.invitations.length > 0 && (mode === "link" || needsManualLink)) {
      return invitationPageResponse(
        renderInvitationIssuedPage({
          title: "Parent account created",
          summary:
            "A parent account has been created and linked to this student. Share the single-use link below with the parent.",
          invitations: result.invitations,
          backHref: `/portal/admin/students/${id}`,
          backLabel: "Back to the student record",
        }),
      );
    }

    return redirect(
      `/portal/admin/students/${id}?parent=${result.invitations.length > 0 ? "invited" : "linked"}`,
    );
  } catch (error) {
    if (error instanceof AdminActionError) {
      return redirect(`/portal/admin/students/${id}?error=${error.code}`);
    }
    console.error(
      "[admin] parent link failed:",
      error instanceof Error ? error.name : "unknown error",
    );
    return redirect(`/portal/admin/students/${id}?error=server`);
  }
}
