import { NextResponse } from "next/server";
import { isSameOrigin } from "@/lib/request";
import { requireMutationUser } from "@/lib/portal/guard";
import { markNotificationsRead } from "@/lib/portal/notifications";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return new NextResponse("Forbidden", { status: 403 });
  }
  const guard = await requireMutationUser(request);
  if ("response" in guard) return guard.response;

  markNotificationsRead(guard.user.id);

  const form = await request.formData();
  const returnTo = String(form.get("return_to") ?? "/portal/student");
  const safeReturn = returnTo.startsWith("/portal/student")
    ? returnTo
    : "/portal/student";

  return NextResponse.redirect(new URL(safeReturn, request.url), 303);
}
