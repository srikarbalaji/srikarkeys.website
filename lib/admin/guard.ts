import { NextResponse } from "next/server";
import { getSessionUser, type SessionUser } from "@/lib/auth";
import { isSameOrigin } from "@/lib/request";

/**
 * Guard for every Admin mutation.
 *
 * Route handlers are reachable directly, so an origin check, a server-side
 * session lookup and an explicit role check run before any write. The Admin
 * pages hide these forms from other roles, but that is never the control.
 */
export async function requireAdminMutation(
  request: Request,
): Promise<{ user: SessionUser } | { response: NextResponse }> {
  if (!isSameOrigin(request)) {
    return { response: new NextResponse("Forbidden", { status: 403 }) };
  }

  const user = await getSessionUser();
  if (!user) {
    return {
      response: NextResponse.redirect(
        new URL("/portal/admin/login", request.url),
        303,
      ),
    };
  }

  if (user.role !== "admin") {
    return { response: new NextResponse("Forbidden", { status: 403 }) };
  }

  return { user };
}
