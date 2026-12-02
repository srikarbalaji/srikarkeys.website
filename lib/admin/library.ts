import { randomUUID } from "node:crypto";
import { all, one, run } from "@/lib/db";
import { recordAudit } from "@/lib/portal/audit";
import { clearLibraryNotifications } from "@/lib/portal/notifications";
import { storeUpload, UploadError } from "@/lib/portal/uploads";
import {
  isSafeExternalUrl,
  parseVideoUrl,
  videoEmbedSrc,
} from "@/lib/portal/video-embeds";

/**
 * Admin management of the shared resources table.
 *
 * The video library and the learning-resource library are the same table,
 * distinguished by `kind` and refined by `material_type`. Every read used by
 * an Admin page is here; every write validates input, is parameterised, and
 * records an audit entry. Students only ever see published, non-archived rows
 * through the portal queries, and files are still served by the authenticated
 * download route.
 */

export type LibraryKind = "video" | "pdf" | "link";

export const libraryKindLabels: Record<LibraryKind, string> = {
  video: "Video",
  pdf: "Document",
  link: "Link",
};

export type MaterialOption = { value: string; label: string };

/** What each library accepts. Values are validated in code, not by the UI. */
export const materialOptions: Record<LibraryKind, MaterialOption[]> = {
  video: [
    { value: "lesson", label: "Lesson recording" },
    { value: "technique", label: "Technique demonstration" },
    { value: "repertoire", label: "Repertoire" },
    { value: "theory", label: "Theory lesson" },
  ],
  pdf: [
    { value: "pdf", label: "PDF study material" },
    { value: "worksheet", label: "Worksheet" },
    { value: "practice", label: "Practice exercise" },
    { value: "exam", label: "Examination preparation" },
    { value: "theory", label: "Music theory" },
    { value: "repertoire", label: "Sheet music" },
  ],
  link: [
    { value: "reference", label: "External reference" },
    { value: "sheet_music", label: "Sheet music source" },
    { value: "theory", label: "Music theory" },
    { value: "exam", label: "Examination reference" },
  ],
};

export const libraryCategories: MaterialOption[] = [
  { value: "lesson", label: "Lesson" },
  { value: "sheet_music", label: "Sheet music" },
  { value: "theory", label: "Theory" },
  { value: "scales", label: "Scales" },
  { value: "composers", label: "Composers" },
  { value: "history", label: "History" },
  { value: "sight_reading", label: "Sight reading" },
  { value: "technique", label: "Technique" },
  { value: "repertoire", label: "Repertoire" },
];

export const audienceLabels: Record<string, string> = {
  all: "Every student",
  student: "One student",
  course: "One course group",
};

export type LibraryRow = {
  id: string;
  title: string;
  description: string | null;
  kind: LibraryKind;
  materialType: string | null;
  category: string | null;
  level: string | null;
  instrument: string | null;
  audience: string;
  courseId: string | null;
  courseTitle: string | null;
  studentId: string | null;
  studentName: string | null;
  isPublished: number;
  archivedAt: string | null;
  url: string | null;
  videoProvider: string | null;
  fileId: string | null;
  fileName: string | null;
  fileSize: number | null;
  thumbnailFileId: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string | null;
};

const selectColumns = `
  r.id, r.title, r.description, r.kind, r.material_type AS materialType,
  r.category, r.level, r.instrument, r.audience, r.course_id AS courseId,
  c.title AS courseTitle, r.student_id AS studentId, s.full_name AS studentName,
  r.is_published AS isPublished, r.archived_at AS archivedAt, r.url,
  r.video_provider AS videoProvider, r.file_id AS fileId,
  f.original_name AS fileName, f.size_bytes AS fileSize,
  r.thumbnail_file_id AS thumbnailFileId, r.sort_order AS sortOrder,
  r.created_at AS createdAt, r.updated_at AS updatedAt`;

const selectJoins = `
  FROM resources r
  LEFT JOIN courses c ON c.id = r.course_id
  LEFT JOIN students s ON s.id = r.student_id
  LEFT JOIN files f ON f.id = r.file_id`;

export function listLibrary(
  kind: LibraryKind,
  options: { q?: string; status?: string; category?: string; limit?: number } = {},
): LibraryRow[] {
  const params: (string | number)[] = [kind];
  let filter = "";
  if (options.q) {
    filter += " AND (lower(r.title) LIKE ? OR lower(coalesce(r.description,'')) LIKE ?)";
    const like = `%${options.q.toLowerCase()}%`;
    params.push(like, like);
  }
  if (options.status === "published") filter += " AND r.is_published = 1 AND r.archived_at IS NULL";
  if (options.status === "draft") filter += " AND r.is_published = 0 AND r.archived_at IS NULL";
  if (options.status === "archived") filter += " AND r.archived_at IS NOT NULL";
  if (options.status === "live") filter += " AND r.archived_at IS NULL";
  if (options.category) {
    filter += " AND r.category = ?";
    params.push(options.category);
  }
  params.push(options.limit ?? 200);
  return all<LibraryRow>(
    `SELECT ${selectColumns}${selectJoins}
      WHERE r.kind = ?${filter}
      ORDER BY (r.archived_at IS NOT NULL), r.sort_order, r.created_at DESC
      LIMIT ?`,
    ...params,
  );
}

export function libraryRow(id: string): LibraryRow | undefined {
  return one<LibraryRow>(
    `SELECT ${selectColumns}${selectJoins} WHERE r.id = ?`,
    id,
  );
}

export function libraryCounts(kind: LibraryKind): {
  total: number;
  published: number;
  draft: number;
  archived: number;
} {
  const row = one<{ total: number; published: number; draft: number; archived: number }>(
    `SELECT COUNT(*) AS total,
            COALESCE(SUM(CASE WHEN is_published = 1 AND archived_at IS NULL THEN 1 ELSE 0 END), 0) AS published,
            COALESCE(SUM(CASE WHEN is_published = 0 AND archived_at IS NULL THEN 1 ELSE 0 END), 0) AS draft,
            COALESCE(SUM(CASE WHEN archived_at IS NOT NULL THEN 1 ELSE 0 END), 0) AS archived
       FROM resources WHERE kind = ?`,
    kind,
  );
  return {
    total: row?.total ?? 0,
    published: row?.published ?? 0,
    draft: row?.draft ?? 0,
    archived: row?.archived ?? 0,
  };
}

export function embedFor(row: Pick<LibraryRow, "videoProvider" | "url">): string | undefined {
  return videoEmbedSrc(row.videoProvider, row.url);
}

export function canPlayVideo(row: Pick<LibraryRow, "fileId" | "url">): boolean {
  return Boolean(row.fileId || row.url);
}

export function materialLabel(value: string | null): string | null {
  if (!value) return null;
  for (const options of Object.values(materialOptions)) {
    const match = options.find((option) => option.value === value);
    if (match) return match.label;
  }
  return null;
}

/** Documents and links share one admin library screen. */
export function listResources(
  options: {
    q?: string;
    status?: string;
    category?: string;
    kind?: "pdf" | "link";
    limit?: number;
  } = {},
): LibraryRow[] {
  const params: (string | number)[] = [];
  let filter = " AND r.kind IN ('pdf', 'link')";
  if (options.kind) {
    filter = " AND r.kind = ?";
    params.push(options.kind);
  }
  if (options.q) {
    filter += " AND (lower(r.title) LIKE ? OR lower(coalesce(r.description,'')) LIKE ?)";
    const like = `%${options.q.toLowerCase()}%`;
    params.push(like, like);
  }
  if (options.status === "published") filter += " AND r.is_published = 1 AND r.archived_at IS NULL";
  if (options.status === "draft") filter += " AND r.is_published = 0 AND r.archived_at IS NULL";
  if (options.status === "archived") filter += " AND r.archived_at IS NOT NULL";
  if (options.category) {
    filter += " AND r.category = ?";
    params.push(options.category);
  }
  params.push(options.limit ?? 200);
  return all<LibraryRow>(
    `SELECT ${selectColumns}${selectJoins}
      WHERE 1 = 1${filter}
      ORDER BY (r.archived_at IS NOT NULL), r.sort_order, r.created_at DESC
      LIMIT ?`,
    ...params,
  );
}

export function resourceCounts(): {
  total: number;
  published: number;
  draft: number;
  archived: number;
} {
  const row = one<{ total: number; published: number; draft: number; archived: number }>(
    `SELECT COUNT(*) AS total,
            COALESCE(SUM(CASE WHEN is_published = 1 AND archived_at IS NULL THEN 1 ELSE 0 END), 0) AS published,
            COALESCE(SUM(CASE WHEN is_published = 0 AND archived_at IS NULL THEN 1 ELSE 0 END), 0) AS draft,
            COALESCE(SUM(CASE WHEN archived_at IS NOT NULL THEN 1 ELSE 0 END), 0) AS archived
       FROM resources WHERE kind IN ('pdf', 'link')`,
  );
  return {
    total: row?.total ?? 0,
    published: row?.published ?? 0,
    draft: row?.draft ?? 0,
    archived: row?.archived ?? 0,
  };
}

export type LibraryFormOptions = {
  courses: { id: string; title: string; level: string }[];
  students: { id: string; fullName: string }[];
  levels: string[];
};

/** Select options for the admin library editors (active records only). */
export function libraryFormOptions(): LibraryFormOptions {
  const courses = all<{ id: string; title: string; level: string }>(
    "SELECT id, title, level FROM courses WHERE is_active = 1 ORDER BY sort_order, title",
  );
  const students = all<{ id: string; fullName: string }>(
    "SELECT id, full_name AS fullName FROM students WHERE status <> 'completed' ORDER BY full_name",
  );
  const levels = [...new Set(courses.map((course) => course.level).filter(Boolean))].sort();
  return { courses, students, levels };
}

/* ------------------------------------------------------------------ */
/* Writes                                                             */
/* ------------------------------------------------------------------ */

export type SaveResult = { id: string } | { error: string };

const MAX_DESCRIPTION = 2000;

function text(form: FormData, name: string, max: number): string {
  return String(form.get(name) ?? "").trim().slice(0, max);
}

function chosen<T extends string>(value: string, allowed: readonly T[]): T | null {
  return (allowed as readonly string[]).includes(value) ? (value as T) : null;
}

function fileFrom(form: FormData, name: string): File | null {
  const value = form.get(name);
  return value instanceof File && value.size > 0 ? value : null;
}

export async function saveLibraryItem(input: {
  actorUserId: string;
  kind: LibraryKind;
  id?: string;
  form: FormData;
}): Promise<SaveResult> {
  const { form, kind, actorUserId } = input;
  const existing = input.id ? libraryRow(input.id) : undefined;
  if (input.id && !existing) return { error: "not_found" };
  if (existing && existing.kind !== kind) return { error: "not_found" };

  const title = text(form, "title", 160);
  if (title.length < 3) return { error: "invalid_title" };

  const description = text(form, "description", MAX_DESCRIPTION) || null;
  const materialType = chosen(
    text(form, "material_type", 40),
    materialOptions[kind].map((option) => option.value),
  );
  if (!materialType) return { error: "invalid_material" };

  const categoryRaw = text(form, "category", 40);
  const category = categoryRaw ? chosen(categoryRaw, libraryCategories.map((c) => c.value)) : null;
  if (categoryRaw && !category) return { error: "invalid_category" };

  const level = text(form, "level", 60) || null;
  const instrument = text(form, "instrument", 60) || null;

  const audienceRaw = text(form, "audience", 20) || "all";
  const audience = chosen(audienceRaw, ["all", "student", "course"] as const);
  if (!audience) return { error: "invalid_audience" };

  const studentId = audience === "student" ? text(form, "student_id", 64) : null;
  if (audience === "student") {
    if (!studentId || !one("SELECT id FROM students WHERE id = ?", studentId)) {
      return { error: "missing_student" };
    }
  }

  const courseId = audience === "course" ? text(form, "course_id", 64) : null;
  if (audience === "course") {
    if (!courseId || !one("SELECT id FROM courses WHERE id = ?", courseId)) {
      return { error: "missing_course" };
    }
  }

  /* URLs are rebuilt from the parsed value, never stored as typed. */
  const rawUrl = text(form, "url", 2000);
  let url: string | null = existing?.url ?? null;
  let videoProvider: string | null = existing?.videoProvider ?? null;

  if (kind === "video") {
    if (rawUrl) {
      const source = parseVideoUrl(rawUrl);
      if (!source) return { error: "unsupported_video" };
      url = source.url;
      videoProvider = source.provider;
    } else if (input.id && !rawUrl) {
      // Clearing the field clears any hosted link; an upload may still exist.
      url = null;
      videoProvider = null;
    }
  } else {
    if (rawUrl) {
      if (!isSafeExternalUrl(rawUrl)) return { error: "invalid_url" };
      url = rawUrl;
    } else {
      url = null;
    }
    videoProvider = null;
  }

  let fileId = existing?.fileId ?? null;
  const upload = fileFrom(form, "file");
  if (upload) {
    try {
      const stored = await storeUpload({
        file: upload,
        uploadedByUserId: actorUserId,
        purpose: kind === "video" ? "video" : "resource",
        studentId: audience === "student" ? studentId : null,
        visibility: "course",
      });
      fileId = stored.id;
    } catch (error) {
      if (error instanceof UploadError) {
        return { error: uploadErrorCode(error) };
      }
      throw error;
    }
  }

  let thumbnailFileId = existing?.thumbnailFileId ?? null;
  const thumbnail = fileFrom(form, "thumbnail");
  if (thumbnail) {
    try {
      const stored = await storeUpload({
        file: thumbnail,
        uploadedByUserId: actorUserId,
        purpose: "photo",
        visibility: "course",
      });
      thumbnailFileId = stored.id;
    } catch (error) {
      if (error instanceof UploadError) {
        return { error: uploadErrorCode(error, "invalid_thumbnail") };
      }
      throw error;
    }
  }

  const wantsPublished = text(form, "status", 20) === "published";
  if (wantsPublished && !fileId && !url) return { error: "missing_content" };
  const isPublished = wantsPublished ? 1 : 0;

  const sortOrder = Number.parseInt(text(form, "sort_order", 10) || "0", 10);
  const now = new Date().toISOString();

  if (existing) {
    run(
      `UPDATE resources
          SET title = ?, description = ?, material_type = ?, category = ?, level = ?,
              instrument = ?, audience = ?, student_id = ?, course_id = ?, url = ?,
              video_provider = ?, file_id = ?, thumbnail_file_id = ?, is_published = ?,
              sort_order = ?, updated_at = ?
        WHERE id = ?`,
      title,
      description,
      materialType,
      category,
      level,
      instrument,
      audience,
      studentId,
      courseId,
      url,
      videoProvider,
      fileId,
      thumbnailFileId,
      isPublished,
      Number.isFinite(sortOrder) ? sortOrder : 0,
      now,
      existing.id,
    );

    // Taking an item offline must not leave a notification pointing at it.
    if (isPublished === 0) clearLibraryNotifications(existing.id);

    recordAudit({
      actorUserId,
      action: "library.update",
      entity: "resources",
      entityId: existing.id,
      detail: `${kind} · ${title}`,
    });
    return { id: existing.id };
  }

  const id = randomUUID();
  run(
    `INSERT INTO resources
       (id, teacher_id, student_id, course_id, title, description, kind, url,
        created_at, category, level, instrument, audience, is_published, sort_order,
        file_id, thumbnail_url, updated_at, archived_at, material_type,
        video_provider, thumbnail_file_id, created_by_user_id)
     VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, NULL, ?, ?, ?, ?)`,
    id,
    studentId,
    courseId,
    title,
    description,
    kind,
    url,
    now,
    category,
    level,
    instrument,
    audience,
    isPublished,
    Number.isFinite(sortOrder) ? sortOrder : 0,
    fileId,
    now,
    materialType,
    videoProvider,
    thumbnailFileId,
    actorUserId,
  );

  recordAudit({
    actorUserId,
    action: "library.create",
    entity: "resources",
    entityId: id,
    detail: `${kind} · ${title}`,
  });
  return { id };
}

function uploadErrorCode(
  error: UploadError,
  fallback: "invalid_file" | "invalid_thumbnail" = "invalid_file",
): string {
  if (error.code === "too_large") return "file_too_large";
  if (error.code === "empty") return "file_empty";
  return fallback;
}

export type StatusResult = { ok: true } | { error: string };

export function setLibraryStatus(input: {
  actorUserId: string;
  id: string;
  action: "publish" | "unpublish" | "archive";
}): StatusResult {
  const row = libraryRow(input.id);
  if (!row) return { error: "not_found" };
  const now = new Date().toISOString();

  if (input.action === "publish") {
    if (row.archivedAt) return { error: "archived" };
    if (!row.fileId && !row.url) return { error: "missing_content" };
    run(
      "UPDATE resources SET is_published = 1, updated_at = ? WHERE id = ?",
      now,
      row.id,
    );
  } else if (input.action === "unpublish") {
    run(
      "UPDATE resources SET is_published = 0, updated_at = ? WHERE id = ?",
      now,
      row.id,
    );
    clearLibraryNotifications(row.id);
  } else {
    run(
      "UPDATE resources SET is_published = 0, archived_at = ?, updated_at = ? WHERE id = ?",
      now,
      now,
      row.id,
    );
    clearLibraryNotifications(row.id);
  }

  recordAudit({
    actorUserId: input.actorUserId,
    action: `library.${input.action}`,
    entity: "resources",
    entityId: row.id,
    detail: `${row.kind} · ${row.title}`,
  });
  return { ok: true };
}
