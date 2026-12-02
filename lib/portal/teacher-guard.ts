import { NextResponse } from "next/server";
import { findTeacherAccount, getSessionUser, type TeacherAccount } from "@/lib/auth";
import { isSameOrigin } from "@/lib/request";

/**
 * Guard for every Teacher Portal mutation.
 *
 * Route handlers are reachable directly, so the origin check, the session
 * lookup and the role check all run before any write. Page-level hiding is
 * never the control. The returned teacher row is the only id used to scope
 * reads and writes, so a submitted teacher id can never widen access.
 */
export async function requireTeacherMutation(request: Request): Promise<
  | { user: { id: string; email: string; fullName: string; role: string }; teacher: TeacherAccount }
  | { response: NextResponse }
> {
  if (!isSameOrigin(request)) {
    return { response: new NextResponse("Forbidden", { status: 403 }) };
  }

  const user = await getSessionUser();
  if (!user) {
    return {
      response: NextResponse.redirect(new URL("/portal/teacher/login", request.url), 303),
    };
  }

  if (user.role !== "teacher") {
    return { response: new NextResponse("Teachers only", { status: 403 }) };
  }

  const teacher = findTeacherAccount(user.id);
  if (!teacher) {
    return { response: new NextResponse("Teacher account not linked", { status: 403 }) };
  }

  return { user, teacher };
}

/** Only same-site teacher paths are accepted as a return destination. */
export function safeTeacherReturn(value: unknown, fallback: string): string {
  const path = String(value ?? "");
  if (!path.startsWith("/portal/teacher") || path.startsWith("//")) {
    return fallback;
  }
  return path;
}

export function withQuery(path: string, key: string, value: string): string {
  const separator = path.includes("?") ? "&" : "?";
  return `${path}${separator}${key}=${encodeURIComponent(value)}`;
}
