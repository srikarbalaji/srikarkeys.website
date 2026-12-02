import { NextResponse } from "next/server";
import { requireAdminMutation } from "@/lib/admin/guard";
import { saveCourse, setCourseActive } from "@/lib/admin/courses";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BASE = "/portal/admin/courses";

function redirect(path: string, request: Request) {
  return NextResponse.redirect(new URL(path, request.url), 303);
}

/**
 * POST /api/portal/admin/courses
 *
 * action=save        create or update a course
 * action=activate    offer it to new enrolments again
 * action=deactivate  hide it without touching enrolments or classes
 *
 * Admin-only, same-origin, parameterised. Every branch records an audit entry.
 */
export async function POST(request: Request) {
  const guard = await requireAdminMutation(request);
  if ("response" in guard) return guard.response;

  const form = await request.formData();
  const action = String(form.get("action") ?? "save");
  const id = String(form.get("id") ?? "").trim();
  const requested = String(form.get("return_to") ?? "");
  const returnTo =
    requested.startsWith(BASE) && !requested.startsWith("//")
      ? requested
      : id
        ? `${BASE}/${id}`
        : BASE;

  if (action === "save") {
    const result = saveCourse({
      actorUserId: guard.user.id,
      courseId: id || undefined,
      form,
    });
    if (!result.ok) {
      return redirect(`${returnTo}?error=${result.error}`, request);
    }
    return redirect(
      id ? `${BASE}/${result.id}?saved=1` : `${BASE}?created=1`,
      request,
    );
  }

  if (action === "activate" || action === "deactivate") {
    if (!id) return redirect(`${BASE}?error=not_found`, request);
    const result = setCourseActive({
      actorUserId: guard.user.id,
      courseId: id,
      active: action === "activate",
    });
    if (!result.ok) {
      return redirect(`${BASE}/${id}?error=${result.error}`, request);
    }
    return redirect(
      `${BASE}/${result.id}?activated=${action === "activate" ? "1" : "0"}`,
      request,
    );
  }

  return redirect(`${returnTo}?error=invalid_action`, request);
}
