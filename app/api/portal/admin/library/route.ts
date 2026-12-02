import { NextResponse } from "next/server";
import { requireAdminMutation } from "@/lib/admin/guard";
import {
  saveLibraryItem,
  setLibraryStatus,
  type LibraryKind,
} from "@/lib/admin/library";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const kinds: LibraryKind[] = ["video", "pdf", "link"];

function baseFor(kind: LibraryKind): string {
  return kind === "video" ? "/portal/admin/videos" : "/portal/admin/resources";
}

/**
 * POST /api/portal/admin/library
 *
 * action=save      create or update a video / document / link
 * action=publish   make a saved item visible to its audience
 * action=unpublish hide it again without losing the record
 * action=archive   retire it; archived items are never served
 *
 * Admin-only, same-origin, parameterised. Uploads go through the shared
 * validated store, and every branch records an audit entry.
 */
export async function POST(request: Request) {
  const guard = await requireAdminMutation(request);
  if ("response" in guard) return guard.response;

  const form = await request.formData();
  const kind = String(form.get("kind") ?? "") as LibraryKind;
  if (!kinds.includes(kind)) {
    return NextResponse.redirect(
      new URL("/portal/admin/resources?error=invalid_kind", request.url),
      303,
    );
  }

  const base = baseFor(kind);
  const id = String(form.get("id") ?? "").trim();
  const action = String(form.get("action") ?? "save");
  const requested = String(form.get("return_to") ?? "");
  const fallback = id ? `${base}/${id}` : `${base}/new`;
  const returnTo =
    requested.startsWith(base) && !requested.startsWith("//") ? requested : fallback;

  if (action === "save") {
    try {
      const result = await saveLibraryItem({
        actorUserId: guard.user.id,
        kind,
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
    } catch (error) {
      console.error(
        "[admin] library save failed:",
        error instanceof Error ? error.name : "unknown error",
      );
      return NextResponse.redirect(
        new URL(`${returnTo}?error=server`, request.url),
        303,
      );
    }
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

  try {
    const result = setLibraryStatus({
      actorUserId: guard.user.id,
      id,
      action,
    });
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
  } catch (error) {
    console.error(
      "[admin] library status failed:",
      error instanceof Error ? error.name : "unknown error",
    );
    return NextResponse.redirect(
      new URL(`${base}/${id}?error=server`, request.url),
      303,
    );
  }
}
