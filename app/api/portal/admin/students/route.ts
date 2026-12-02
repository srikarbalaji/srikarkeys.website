import { NextResponse } from "next/server";
import { requireAdminMutation } from "@/lib/admin/guard";
import {
  AdminActionError,
  createStudentAccount,
} from "@/lib/admin/provisioning";
import {
  invitationPageResponse,
  renderInvitationIssuedPage,
} from "@/lib/invitations/issued-page";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/portal/admin/students — create a student account.
 *
 * Admin only. The account is created deactivated and can only be activated by
 * the invitation it comes with. Two delivery modes: return the link once
 * (copy-link) or email it through the configured provider.
 */
export async function POST(request: Request) {
  const guard = await requireAdminMutation(request);
  if ("response" in guard) return guard.response;

  const form = await request.formData();
  const mode = form.get("mode") === "email" ? "email" : "link";
  const redirect = (path: string) =>
    NextResponse.redirect(new URL(path, request.url), 303);

  const fullName = String(form.get("full_name") ?? "").trim();

  try {
    const result = await createStudentAccount({
      actorUserId: guard.user.id,
      fullName,
      email: String(form.get("email") ?? ""),
      dateOfBirth: String(form.get("date_of_birth") ?? ""),
      guardianName: String(form.get("guardian_name") ?? ""),
      level: String(form.get("level") ?? ""),
      courseId: String(form.get("course_id") ?? "") || null,
      teacherId: String(form.get("teacher_id") ?? "") || null,
      parentEmail: String(form.get("parent_email") ?? ""),
      mode,
    });

    // If email delivery is unavailable, show the link immediately rather than
    // leaving the admin without a way to invite the family.
    const needsManualLink = result.invitations.some(
      (invitation) => invitation.delivery !== "sent",
    );

    if (mode === "link" || needsManualLink) {
      return invitationPageResponse(
        renderInvitationIssuedPage({
          title: "Student account created",
          summary: `${fullName} has a new account and invitation. The link below is shown once — share it with the student or parent.`,
          invitations: result.invitations,
          backHref: `/portal/admin/students/${result.studentId}`,
          backLabel: "Open the student record",
        }),
      );
    }

    return redirect(
      `/portal/admin/students/${result.studentId}?created=1`,
    );
  } catch (error) {
    if (error instanceof AdminActionError) {
      return redirect(`/portal/admin/students/new?error=${error.code}`);
    }
    console.error(
      "[admin] student creation failed:",
      error instanceof Error ? error.name : "unknown error",
    );
    return redirect("/portal/admin/students/new?error=server");
  }
}
