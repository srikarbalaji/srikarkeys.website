import { NextResponse } from "next/server";
import {
  getSessionUser,
  teacherCanAccessStudent,
  userCanAccessStudent,
} from "@/lib/auth";
import { one } from "@/lib/db";
import {
  homeworkFileVisibleToUser,
  resourceVisibleToUser,
  thumbnailVisibleToUser,
} from "@/lib/portal/access";
import { teacherCanAccessLibraryFile } from "@/lib/portal/teacher-library";
import { findFile, readStoredFile, UploadError } from "@/lib/portal/uploads";

export const runtime = "nodejs";

/**
 * Authenticated file download and playback.
 *
 * A file is visible to its uploader, the student it belongs to (or that
 * student's linked parents), the teacher it belongs to, a teacher assigned to
 * the student, an admin, or any student the user can access when the file
 * backs a published resource whose audience allows them. Everything else is a
 * 404 so IDs cannot be probed.
 *
 * Supports HTTP Range requests so video and audio can seek, and serves
 * media/PDF inline unless `?download=1` is present.
 */
export async function GET(
  request: Request,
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
      ? one<{ id: string }>("SELECT id FROM teachers WHERE user_id = ?", user.id)
      : undefined;

  const allowed =
    isAdmin ||
    isUploader ||
    (file.teacher_id !== null && teacher?.id === file.teacher_id) ||
    (file.student_id !== null &&
      (userCanAccessStudent(user, file.student_id) ||
        (teacher !== undefined &&
          teacherCanAccessStudent(teacher.id, file.student_id)))) ||
    (file.purpose === "resource" && resourceVisibleToUser(user, file.id)) ||
    (file.purpose === "photo" && thumbnailVisibleToUser(user, file.id)) ||
    (teacher !== undefined &&
      (file.purpose === "resource" || file.purpose === "photo" || file.purpose === "video") &&
      teacherCanAccessLibraryFile(teacher.id, file.id)) ||
    ((file.purpose === "homework" || file.purpose === "resource") &&
      homeworkFileVisibleToUser(user, file.id));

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

  const url = new URL(request.url);
  const forceDownload = url.searchParams.get("download") === "1";
  const inline =
    !forceDownload &&
    (file.mime_type.startsWith("image/") ||
      file.mime_type.startsWith("video/") ||
      file.mime_type.startsWith("audio/") ||
      file.mime_type === "application/pdf");

  // Byte-range support: media players and PDF viewers ask for slices.
  const rangeHeader = request.headers.get("range");
  let start = 0;
  let end = body.length - 1;
  let partial = false;

  if (rangeHeader) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
    if (!match) {
      return new NextResponse(null, {
        status: 416,
        headers: { "Content-Range": `bytes */${body.length}` },
      });
    }
    const [, rawStart, rawEnd] = match;
    if (rawStart === "" && rawEnd === "") {
      return new NextResponse(null, {
        status: 416,
        headers: { "Content-Range": `bytes */${body.length}` },
      });
    }
    if (rawStart === "") {
      start = Math.max(0, body.length - Number(rawEnd));
      end = body.length - 1;
    } else {
      start = Number(rawStart);
      end = rawEnd === "" ? body.length - 1 : Number(rawEnd);
    }
    if (
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      start > end ||
      start >= body.length
    ) {
      return new NextResponse(null, {
        status: 416,
        headers: { "Content-Range": `bytes */${body.length}` },
      });
    }
    end = Math.min(end, body.length - 1);
    partial = true;
  }

  const chunk = partial ? body.subarray(start, end + 1) : body;
  const safeName = file.original_name.replace(/["\r\n]/g, "");

  const headers: Record<string, string> = {
    "Content-Type": file.mime_type,
    "Content-Length": String(chunk.length),
    "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${safeName}"`,
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "Accept-Ranges": "bytes",
  };
  if (partial) headers["Content-Range"] = `bytes ${start}-${end}/${body.length}`;

  return new NextResponse(new Uint8Array(chunk), {
    status: partial ? 206 : 200,
    headers,
  });
}
