import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { one, run } from "@/lib/db";
import { isSameOrigin } from "@/lib/request";
import { recordAudit } from "@/lib/portal/audit";
import { storeUpload, UploadError } from "@/lib/portal/uploads";

export const runtime = "nodejs";

function safeReturn(value: FormDataEntryValue | null): string {
  const path = String(value ?? "");
  return /^\/portal\/student\/homework\/[A-Za-z0-9-]+$/.test(path)
    ? path
    : "/portal/student/homework";
}

/**
 * Student homework submission.
 *
 * Students only, and only for an assignment that belongs to their own student
 * record. The file (optional) is validated and stored by the shared upload
 * helper; parents are read-only and teachers are refused.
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
  if (user.role !== "student") {
    return new NextResponse("Students only", { status: 403 });
  }

  const form = await request.formData();
  const assignmentId = String(form.get("assignment_id") ?? "");
  const note = String(form.get("note") ?? "").trim().slice(0, 2000);
  const file = form.get("file");
  const returnTo = safeReturn(form.get("return_to"));
  const fail = (code: string) =>
    NextResponse.redirect(new URL(`${returnTo}?error=${code}`, request.url), 303);

  const student = one<{ id: string }>(
    "SELECT id FROM students WHERE login_user_id = ?",
    user.id,
  );
  if (!student) return fail("account");

  const assignment = one<{
    id: string;
    status: string;
    homeworkStatus: string;
  }>(
    `SELECT ha.id, ha.status, h.status AS homeworkStatus
       FROM homework_assignments ha
       JOIN homework h ON h.id = ha.homework_id
      WHERE ha.id = ? AND ha.student_id = ?`,
    assignmentId,
    student.id,
  );
  if (!assignment) return fail("missing");
  if (assignment.homeworkStatus !== "published") return fail("closed");
  if (assignment.status === "completed") return fail("reviewed");

  let fileId: string | null = null;
  if (file instanceof File && file.size > 0) {
    try {
      const stored = await storeUpload({
        file,
        uploadedByUserId: user.id,
        purpose: "submission",
        studentId: student.id,
        visibility: "student",
      });
      fileId = stored.id;
    } catch (error) {
      if (error instanceof UploadError) return fail("file");
      throw error;
    }
  }

  if (!note && !fileId && assignment.status !== "submitted") {
    return fail("empty");
  }

  const now = new Date().toISOString();
  run(
    `UPDATE homework_assignments
        SET status = 'submitted',
            submitted_at = ?,
            submission_note = COALESCE(?, submission_note),
            submission_file_id = COALESCE(?, submission_file_id)
      WHERE id = ? AND student_id = ?`,
    now,
    note || null,
    fileId,
    assignmentId,
    student.id,
  );

  recordAudit({
    actorUserId: user.id,
    action: "homework.submit",
    entity: "homework_assignments",
    entityId: assignmentId,
    detail: fileId ? "submission with file" : "submission note",
  });

  return NextResponse.redirect(new URL(`${returnTo}?submitted=1`, request.url), 303);
}
