import { NextResponse } from "next/server";
import {
  requireTeacherMutation,
  safeTeacherReturn,
  withQuery,
} from "@/lib/portal/teacher-guard";
import { reportFieldsFrom } from "@/lib/portal/teacher-report-form";
import { updateReport } from "@/lib/portal/teacher-writes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/portal/teacher/reports/[id]
 *
 * action=save    keep or update a draft (only while draft/returned)
 * action=submit  validate all seven categories and send it to the academy
 *
 * Submitted and published reports are refused server-side; a teacher cannot
 * publish a report.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const guard = await requireTeacherMutation(request);
  if ("response" in guard) return guard.response;

  const { id } = await params;
  const form = await request.formData();
  const returnTo = safeTeacherReturn(
    form.get("return_to"),
    `/portal/teacher/reports/${id}`,
  );
  const redirect = (path: string) =>
    NextResponse.redirect(new URL(path, request.url), 303);

  // A teacher may only save a draft or submit for review. Anything else —
  // including a crafted action=publish — is refused instead of being treated
  // as a save.
  const rawAction = String(form.get("action") ?? "save");
  if (rawAction !== "save" && rawAction !== "submit") {
    return redirect(withQuery(returnTo, "error", "invalid_action"));
  }
  const action = rawAction;

  try {
    const result = updateReport({
      actorUserId: guard.user.id,
      teacherId: guard.teacher.id,
      reportId: id,
      action,
      fields: reportFieldsFrom(form),
    });

    if ("error" in result) {
      return redirect(withQuery(returnTo, "error", result.error));
    }

    return redirect(
      withQuery(returnTo, "saved", action === "submit" ? "submitted" : "draft"),
    );
  } catch (error) {
    console.error(
      "[teacher] report update failed:",
      error instanceof Error ? error.name : "unknown error",
    );
    return redirect(withQuery(returnTo, "error", "server"));
  }
}
