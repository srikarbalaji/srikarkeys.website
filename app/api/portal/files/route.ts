import { NextResponse } from "next/server";
import { teacherCanAccessStudent } from "@/lib/auth";
import { one } from "@/lib/db";
import { recordAudit } from "@/lib/portal/audit";
import { badRequest, forbidden, requireMutationUser } from "@/lib/portal/guard";
import { storeUpload, UploadError } from "@/lib/portal/uploads";

export const runtime = "nodejs";

const studentPurposes = new Set(["submission"]);
const teacherPurposes = new Set([
  "resource",
  "sheet_music",
  "audio",
  "video",
  "photo",
  "certificate",
]);

/**
 * Authenticated upload endpoint.
 *
 * Students may upload their own homework submissions. Teachers may upload
 * material for students assigned to them, or course/library material. Parents
 * have read-only access to academic records and cannot upload.
 */
export async function POST(request: Request) {
  const guard = await requireMutationUser(request);
  if ("response" in guard) return guard.response;
  const { user } = guard;

  if (user.role === "parent" || user.role === "admin") return forbidden();

  const form = await request.formData();
  const file = form.get("file");
  const purpose = String(form.get("purpose") ?? "").trim();
  const requestedStudentId = String(form.get("student_id") ?? "").trim() || null;

  if (!(file instanceof File)) return badRequest("Attach a file to upload.");
  if (!purpose) return badRequest("Choose what the file is for.");

  if (user.role === "student") {
    if (!studentPurposes.has(purpose)) {
      return badRequest("Students can only upload homework submissions.");
    }

    const student = one<{ id: string }>(
      "SELECT id FROM students WHERE login_user_id = ?",
      user.id,
    );
    if (!student) return forbidden();
    if (requestedStudentId && requestedStudentId !== student.id) {
      return forbidden();
    }

    try {
      const stored = await storeUpload({
        file,
        uploadedByUserId: user.id,
        purpose,
        studentId: student.id,
        visibility: "student",
      });
      recordAudit({
        actorUserId: user.id,
        action: "file.upload",
        entity: "files",
        entityId: stored.id,
        detail: `submission (${stored.sizeBytes} bytes)`,
      });
      return NextResponse.json({ id: stored.id }, { status: 201 });
    } catch (error) {
      if (error instanceof UploadError) return badRequest(error.message);
      throw error;
    }
  }

  if (user.role !== "teacher") return forbidden();
  if (!teacherPurposes.has(purpose)) {
    return badRequest("Choose a valid file purpose.");
  }

  const teacher = one<{ id: string }>(
    "SELECT id FROM teachers WHERE user_id = ?",
    user.id,
  );
  if (!teacher) return forbidden();

  if (requestedStudentId && !teacherCanAccessStudent(teacher.id, requestedStudentId)) {
    return forbidden();
  }

  try {
    const stored = await storeUpload({
      file,
      uploadedByUserId: user.id,
      purpose,
      studentId: requestedStudentId,
      teacherId: teacher.id,
      visibility: requestedStudentId ? "student" : "course",
    });
    recordAudit({
      actorUserId: user.id,
      action: "file.upload",
      entity: "files",
      entityId: stored.id,
      detail: `${purpose} (${stored.sizeBytes} bytes)`,
    });
    return NextResponse.json({ id: stored.id }, { status: 201 });
  } catch (error) {
    if (error instanceof UploadError) return badRequest(error.message);
    throw error;
  }
}
