import { NextResponse } from "next/server";
import {
  authenticate,
  clearLoginFailures,
  createSession,
  isLoginBlocked,
  noteLoginFailure,
  type Role,
} from "@/lib/auth";
import { clientKey, isSameOrigin } from "@/lib/request";

type Portal = "student" | "teacher" | "admin";

const portals: Record<
  Portal,
  { roles: Role[]; loginPath: string; home: string }
> = {
  student: {
    roles: ["student", "parent"],
    loginPath: "/portal/student/login",
    home: "/portal/student",
  },
  teacher: {
    roles: ["teacher"],
    loginPath: "/portal/teacher/login",
    home: "/portal/teacher",
  },
  admin: {
    roles: ["admin"],
    loginPath: "/portal/admin/login",
    home: "/portal/admin",
  },
};

function redirectTo(request: Request, path: string, status = 303) {
  return NextResponse.redirect(new URL(path, request.url), status);
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  const form = await request.formData();
  const portal = String(form.get("portal") ?? "") as Portal;
  const config = portals[portal];
  if (!config) return new NextResponse("Unknown portal", { status: 400 });

  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const requestedNext = String(form.get("next") ?? "");
  const fail = (reason: string) =>
    redirectTo(request, `${config.loginPath}?error=${reason}`);

  if (!email || !password) return fail("missing");

  const throttleKey = `${clientKey(request)}:${portal}:${email.toLowerCase()}`;
  if (isLoginBlocked(throttleKey)) return fail("rate");

  const user = await authenticate(email, password);

  // Wrong password AND wrong role both fail generically: no account probing.
  if (!user || !config.roles.includes(user.role)) {
    noteLoginFailure(throttleKey);
    return fail("invalid");
  }

  clearLoginFailures(throttleKey);
  await createSession(user.id);

  const target =
    requestedNext.startsWith(config.home) ? requestedNext : config.home;
  return redirectTo(request, target);
}
