import { NextResponse } from "next/server";
import { requireAdminMutation } from "@/lib/admin/guard";
import { publishReport, recallReport, returnReport } from "@/lib/admin/reports";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/portal/admin/reports/[id]
 *
 * action=return   send a submitted report back to its teacher with a note
 * action=publish  publish a submitted report card (explicit confirmation)
 * action=recall   take a published card offline so it can be corrected
 *
 * Teachers have no route here and cannot reach this handler: the guard requires
 * an admin session, and the database only moves a report forward from the
 * status each action is allowed to start from.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const guard = await requireAdminMutation(request);
  if ("response" in guard) return guard.response;

  const { id } = await params;
  const form = await request.formData();
  const returnTo = safeAdminReportReturn(form.get("return_to"), id);
  const redirect = (path: string) =>
    NextResponse.redirect(new URL(path, request.url), 303);

  const action = String(form.get("action") ?? "");
  if (action !== "return" && action !== "publish" && action !== "recall") {
    return redirect(`${returnTo}?error=invalid_action`);
  }

  try {
    if (action === "return") {
      const result = returnReport({
        actorUserId: guard.user.id,
        reportId: id,
        note: String(form.get("note") ?? ""),
      });
      if ("error" in result) {
        return redirect(`${returnTo}?error=${result.error}`);
      }
      return redirect(`${returnTo}?returned=1`);
    }

    if (action === "publish") {
      const result = publishReport({
        actorUserId: guard.user.id,
        reportId: id,
        confirmed: String(form.get("confirm") ?? "") === "publish",
      });
      if ("error" in result) {
        return redirect(`${returnTo}?error=${result.error}`);
      }
      return redirect(`${returnTo}?published=1`);
    }

    const result = recallReport({
      actorUserId: guard.user.id,
      reportId: id,
      note: String(form.get("note") ?? ""),
    });
    if ("error" in result) {
      return redirect(`${returnTo}?error=${result.error}`);
    }
    return redirect(`${returnTo}?recalled=1`);
  } catch (error) {
    console.error(
      `[admin] report ${action} failed:`,
      error instanceof Error ? error.name : "unknown error",
    );
    return redirect(`${returnTo}?error=server`);
  }
}

function safeAdminReportReturn(value: FormDataEntryValue | null, id: string): string {
  const path = String(value ?? "");
  if (path.startsWith("/portal/admin/reports/") && !path.startsWith("//")) {
    return path;
  }
  return `/portal/admin/reports/${id}`;
}
