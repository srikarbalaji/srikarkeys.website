import { NextResponse } from "next/server";
import {
  getSessionUser,
  setSelectedStudent,
  userCanAccessStudent,
} from "@/lib/auth";
import { isSameOrigin } from "@/lib/request";

/**
 * Switches the active child for a parent (or one of several linked student
 * records). Ownership is verified against the database, not the form value.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  const user = await getSessionUser();
  if (!user) {
    return NextResponse.redirect(
      new URL("/portal/student/login", request.url),
      303,
    );
  }

  const form = await request.formData();
  const studentId = String(form.get("student_id") ?? "");
  const returnTo = String(form.get("return_to") ?? "/portal/student");

  if (!userCanAccessStudent(user, studentId)) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  await setSelectedStudent(studentId);

  const safeReturn = returnTo.startsWith("/portal/student")
    ? returnTo
    : "/portal/student";
  return NextResponse.redirect(new URL(safeReturn, request.url), 303);
}
