import { NextResponse } from "next/server";
import {
  requireTeacherMutation,
  safeTeacherReturn,
  withQuery,
} from "@/lib/portal/teacher-guard";
import { reportFieldsFrom } from "@/lib/portal/teacher-report-form";
import { createReport, updateReport } from "@/lib/portal/teacher-writes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/portal/teacher/reports
 *
 * Creates a draft report for an assigned student. Teachers can only ever
 * produce a draft or a submitted report: the status written here is never
 * 'published', which belongs to the Admin Portal.
 */
export async function POST(request: Request) {
  const guard = await requireTeacherMutation(request);
  if ("response" in guard) return guard.response;

  const form = await request.formData();
  const returnTo = safeTeacherReturn(
    form.get("return_to"),
    "/portal/teacher/reports/new",
  );
  const redirect = (path: string) =>
    NextResponse.redirect(new URL(path, request.url), 303);

  const rawAction = String(form.get("action") ?? "save");
  if (rawAction !== "save" && rawAction !== "submit") {
    return redirect(withQuery(returnTo, "error", "invalid_action"));
  }
  const action = rawAction;

  const fields = reportFieldsFrom(form);

  try {
    const created = createReport({
      actorUserId: guard.user.id,
      teacherId: guard.teacher.id,
      fields,
    });
    if ("error" in created) {
      return redirect(withQuery(returnTo, "error", created.error));
    }

    const reportPath = `/portal/teacher/reports/${created.reportId}`;

    if (action === "submit") {
      const submitted = updateReport({
        actorUserId: guard.user.id,
        teacherId: guard.teacher.id,
        reportId: created.reportId,
        action: "submit",
        fields,
      });
      if ("error" in submitted) {
        return redirect(withQuery(reportPath, "error", submitted.error));
      }
      return redirect(withQuery(reportPath, "submitted", "1"));
    }

    return redirect(withQuery(reportPath, "created", "1"));
  } catch (error) {
    console.error(
      "[teacher] report create failed:",
      error instanceof Error ? error.name : "unknown error",
    );
    return redirect(withQuery(returnTo, "error", "server"));
  }
}
