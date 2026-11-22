import { NextResponse } from "next/server";
import { getSessionUser, type SessionUser } from "@/lib/auth";
import { isSameOrigin } from "@/lib/request";

/**
 * Shared guard for every portal mutation.
 *
 * Route handlers are reachable directly, so an origin check plus a server-side
 * session lookup must run before any write. Hiding a button is not a check.
 * Returns the session user, or the response to send back unchanged.
 */
export async function requireMutationUser(
  request: Request,
): Promise<{ user: SessionUser } | { response: NextResponse }> {
  if (!isSameOrigin(request)) {
    return { response: new NextResponse("Forbidden", { status: 403 }) };
  }

  const user = await getSessionUser();
  if (!user) {
    return {
      response: NextResponse.redirect(
        new URL("/login", request.url),
        303,
      ),
    };
  }

  return { user };
}

export function forbidden(): NextResponse {
  return new NextResponse("Forbidden", { status: 403 });
}

export function badRequest(message: string): NextResponse {
  return new NextResponse(message, { status: 400 });
}

export function notFound(): NextResponse {
  return new NextResponse("Not found", { status: 404 });
}
