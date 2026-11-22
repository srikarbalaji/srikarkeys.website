import { NextResponse } from "next/server";
import {
  getSessionUser,
  teacherCanAccessStudent,
  userCanAccessStudent,
} from "@/lib/auth";
import { one } from "@/lib/db";
import { findFile, readStoredFile, UploadError } from "@/lib/portal/uploads";

export const runtime = "nodejs";

/**
 * Authenticated file download.
 *
 * A file is visible to its uploader, the student it belongs to (or that
 * student's linked parents), the teacher it belongs to, or a teacher assigned
 * to the student. Everything else is a 404 so IDs cannot be probed.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getSessionUser();
  if (!user) {
    return new NextResponse("Unauthorised", { status: 401 });
  }

  const { id } = await params;
  const file = findFile(id);
  if (!file) return new NextResponse("Not found", { status: 404 });

  const isAdmin = user.role === "admin";
  const isUploader = file.uploaded_by_user_id === user.id;
  const teacher =
    user.role === "teacher"
      ? one<{ id: string }>(
          "SELECT id FROM teachers WHERE user_id = ?",
          user.id,
        )
      : undefined;

  const allowed =
    isAdmin ||
    isUploader ||
    (file.teacher_id !== null && teacher?.id === file.teacher_id) ||
    (file.student_id !== null &&
      (userCanAccessStudent(user, file.student_id) ||
        (teacher !== undefined &&
          teacherCanAccessStudent(teacher.id, file.student_id))));

  if (!allowed) return new NextResponse("Not found", { status: 404 });

  let body: Buffer;
  try {
    body = await readStoredFile(file.storage_key);
  } catch (error) {
    if (error instanceof UploadError) {
      return new NextResponse("Not found", { status: 404 });
    }
    throw error;
  }

  const inline = file.mime_type.startsWith("image/");
  const safeName = file.original_name.replace(/["\r\n]/g, "");

  return new NextResponse(new Uint8Array(body), {
    headers: {
      "Content-Type": file.mime_type,
      "Content-Length": String(body.length),
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${safeName}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
