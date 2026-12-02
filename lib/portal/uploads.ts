import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { one, run } from "@/lib/db";

/**
 * Validated local file storage for portal uploads.
 *
 * Files never go into public/. They are written under .data/uploads with a
 * random name and served only by the authenticated route in
 * app/api/portal/files/[id]. Both the declared MIME type and the file's magic
 * bytes are checked, and the size is capped per kind.
 */

const uploadsRoot = path.join(process.cwd(), ".data", "uploads");

type Kind = "pdf" | "image" | "audio" | "video";

type Rule = {
  mime: string;
  ext: string;
  kind: Kind;
  purpose: string;
  maxBytes: number;
};

const MB = 1024 * 1024;

const rules: Rule[] = [
  { mime: "application/pdf", ext: "pdf", kind: "pdf", purpose: "pdf", maxBytes: 10 * MB },
  { mime: "image/png", ext: "png", kind: "image", purpose: "image", maxBytes: 5 * MB },
  { mime: "image/jpeg", ext: "jpg", kind: "image", purpose: "image", maxBytes: 5 * MB },
  { mime: "audio/mpeg", ext: "mp3", kind: "audio", purpose: "audio", maxBytes: 20 * MB },
  { mime: "audio/mp4", ext: "m4a", kind: "audio", purpose: "audio", maxBytes: 20 * MB },
  { mime: "audio/x-m4a", ext: "m4a", kind: "audio", purpose: "audio", maxBytes: 20 * MB },
  { mime: "video/mp4", ext: "mp4", kind: "video", purpose: "video", maxBytes: 50 * MB },
  { mime: "video/webm", ext: "webm", kind: "video", purpose: "video", maxBytes: 50 * MB },
];

export type UploadErrorCode =
  | "unsupported_type"
  | "empty"
  | "too_large"
  | "content_mismatch";

export class UploadError extends Error {
  readonly code: UploadErrorCode;

  constructor(message: string, code: UploadErrorCode = "unsupported_type") {
    super(message);
    this.code = code;
  }
}

function startsWith(bytes: Uint8Array, signature: number[]): boolean {
  return signature.every((value, index) => bytes[index] === value);
}

function asciiAt(bytes: Uint8Array, offset: number, text: string): boolean {
  return text
    .split("")
    .every((char, index) => bytes[offset + index] === char.charCodeAt(0));
}

/** Magic-byte check, independent of the browser-supplied MIME type. */
function matchesKind(bytes: Uint8Array, kind: Kind): boolean {
  if (kind === "pdf") return asciiAt(bytes, 0, "%PDF");
  if (kind === "image") {
    return (
      startsWith(bytes, [0x89, 0x50, 0x4e, 0x47]) ||
      startsWith(bytes, [0xff, 0xd8, 0xff])
    );
  }
  if (kind === "audio") {
    return (
      asciiAt(bytes, 0, "ID3") ||
      startsWith(bytes, [0xff, 0xfb]) ||
      startsWith(bytes, [0xff, 0xf3]) ||
      startsWith(bytes, [0xff, 0xf2]) ||
      asciiAt(bytes, 4, "ftyp")
    );
  }
  return asciiAt(bytes, 4, "ftyp") || startsWith(bytes, [0x1a, 0x45, 0xdf, 0xa3]);
}

export type ValidatedUpload = {
  buffer: Buffer;
  rule: Rule;
  checksum: string;
};

export async function validateUpload(file: File): Promise<ValidatedUpload> {
  const rule = rules.find((item) => item.mime === file.type);
  if (!rule) {
    throw new UploadError(
      "Unsupported file type. Upload a PDF, PNG, JPEG, MP3, M4A, MP4 or WebM file.",
      "unsupported_type",
    );
  }
  if (file.size === 0) throw new UploadError("The file is empty.", "empty");
  if (file.size > rule.maxBytes) {
    throw new UploadError(
      `That file is too large. The limit for this type is ${Math.round(
        rule.maxBytes / MB,
      )} MB.`,
      "too_large",
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!matchesKind(buffer, rule.kind)) {
    throw new UploadError(
      "The file contents do not match its type. Please upload the original file.",
      "content_mismatch",
    );
  }

  return {
    buffer,
    rule,
    checksum: createHash("sha256").update(buffer).digest("hex"),
  };
}

export type StoredFile = {
  id: string;
  storageKey: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
};

/**
 * The name shown to people and sent in Content-Disposition.
 *
 * A browser sends only the base name, but a crafted request can send any
 * string, so directory separators and control characters are stripped here.
 */
function displayName(raw: string, ext: string): string {
  const base = path
    .basename(raw.replace(/\\/g, "/"))
    .replace(/[\u0000-\u001f\u007f"]/g, "")
    .replace(/^\.+/, "")
    .trim();
  return base.slice(0, 200) || `upload.${ext}`;
}

export async function storeUpload(options: {
  file: File;
  uploadedByUserId: string;
  purpose: string;
  studentId?: string | null;
  teacherId?: string | null;
  visibility?: "private" | "student" | "course";
}): Promise<StoredFile> {
  const { buffer, rule, checksum } = await validateUpload(options.file);

  const now = new Date();
  const folder = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  const id = randomUUID();
  const storageKey = `${folder}/${id}.${rule.ext}`;
  const absolute = path.join(uploadsRoot, storageKey);

  await mkdir(path.dirname(absolute), { recursive: true });
  await writeFile(absolute, buffer);

  run(
    `INSERT INTO files (id, storage_key, original_name, mime_type, size_bytes, checksum,
                        uploaded_by_user_id, student_id, teacher_id, purpose, visibility, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    storageKey,
    displayName(options.file.name, rule.ext),
    rule.mime,
    buffer.length,
    checksum,
    options.uploadedByUserId,
    options.studentId ?? null,
    options.teacherId ?? null,
    options.purpose,
    options.visibility ?? "private",
    now.toISOString(),
  );

  return {
    id,
    storageKey,
    originalName: displayName(options.file.name, rule.ext),
    mimeType: rule.mime,
    sizeBytes: buffer.length,
  };
}

export type FileRow = {
  id: string;
  storage_key: string;
  original_name: string;
  mime_type: string;
  size_bytes: number;
  uploaded_by_user_id: string;
  student_id: string | null;
  teacher_id: string | null;
  purpose: string;
  visibility: "private" | "student" | "course" | "public";
};

export function findFile(id: string): FileRow | undefined {
  return one<FileRow>(
    `SELECT id, storage_key, original_name, mime_type, size_bytes, uploaded_by_user_id,
            student_id, teacher_id, purpose, visibility
       FROM files WHERE id = ?`,
    id,
  );
}

/** Reads a stored file, refusing any path that escapes the uploads root. */
export async function readStoredFile(storageKey: string): Promise<Buffer> {
  const absolute = path.resolve(uploadsRoot, storageKey);
  const root = path.resolve(uploadsRoot);
  if (absolute !== root && !absolute.startsWith(root + path.sep)) {
    throw new UploadError("Invalid storage path.");
  }
  return readFile(absolute);
}
