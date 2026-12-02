import { NextResponse } from "next/server";
import { requireAdminMutation } from "@/lib/admin/guard";
import { saveAnnouncement, setAnnouncementStatus } from "@/lib/admin/announcements";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/portal/admin/announcements
 *
 * action=save      create or update a notice (draft or published)
 * action=publish   publish a draft and materialise its notifications
 * action=unpublish return it to draft and remove those notifications
 * action=archive   retire it permanently; never delivered again
 */
export async function POST(request: Request) {
  const guard = await requireAdminMutation(request);
  if ("response" in guard) return guard.response;

  const base = "/portal/admin/announcements";
  const form = await request.formData();
  const id = String(form.get("id") ?? "").trim();
  const action = String(form.get("action") ?? "save");
  const requested = String(form.get("return_to") ?? "");
  const fallback = id ? `${base}/${id}` : `${base}/new`;
  const returnTo =
    requested.startsWith(base) && !requested.startsWith("//") ? requested : fallback;

  if (action === "save") {
    const result = saveAnnouncement({
      actorUserId: guard.user.id,
      id: id || undefined,
      form,
    });
    if ("error" in result) {
      return NextResponse.redirect(
        new URL(`${returnTo}?error=${result.error}`, request.url),
        303,
      );
    }
    return NextResponse.redirect(
      new URL(`${base}/${result.id}?saved=1`, request.url),
      303,
    );
  }

  if (action !== "publish" && action !== "unpublish" && action !== "archive") {
    return NextResponse.redirect(
      new URL(`${returnTo}?error=invalid_action`, request.url),
      303,
    );
  }
  if (!id) {
    return NextResponse.redirect(new URL(`${base}?error=not_found`, request.url), 303);
  }

  const result = setAnnouncementStatus({ actorUserId: guard.user.id, id, action });
  if ("error" in result) {
    return NextResponse.redirect(
      new URL(`${base}/${id}?error=${result.error}`, request.url),
      303,
    );
  }
  return NextResponse.redirect(
    new URL(`${base}/${id}?updated=${action}`, request.url),
    303,
  );
}
