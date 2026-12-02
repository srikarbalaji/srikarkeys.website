import Link from "next/link";
import {
  libraryCategories,
  libraryKindLabels,
  materialOptions,
  type LibraryFormOptions,
  type LibraryKind,
  type LibraryRow,
} from "@/lib/admin/library";
import { embedFor } from "@/lib/admin/library";
import { Alert } from "@/components/portal/Primitives";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { formatDateTime } from "@/lib/format";

const noticeTone = {
  success: "success",
  error: "error",
  info: "info",
} as const;

/**
 * Create/edit form for a library item.
 *
 * Shared by the video library and the learning-resource library so both keep
 * one set of fields, one upload path and one preview. Nothing here decides
 * permissions: the route handler re-validates every field and the Admin guard
 * checks the session before a write.
 */
export function LibraryEditor({
  kind,
  row,
  options,
  notice,
  error,
}: {
  kind: LibraryKind;
  row?: LibraryRow;
  options: LibraryFormOptions;
  notice?: string;
  error?: string;
}) {
  const base = kind === "video" ? "/portal/admin/videos" : "/portal/admin/resources";
  const materials = materialOptions[kind];
  const returnTo = row ? `${base}/${row.id}` : `${base}/new`;

  return (
    <div className="mt-6 grid gap-5 xl:grid-cols-[1.25fr_1fr]">
      <form
        action="/api/portal/admin/library"
        method="post"
        encType="multipart/form-data"
        className="rounded-card border border-line bg-white p-5 shadow-warm-sm"
      >
        <input type="hidden" name="kind" value={kind} />
        {row && <input type="hidden" name="id" value={row.id} />}
        <input type="hidden" name="action" value="save" />
        <input type="hidden" name="return_to" value={returnTo} />

        <h2 className="type-h4">
          {row ? `Edit ${libraryKindLabels[kind].toLowerCase()}` : `New ${libraryKindLabels[kind].toLowerCase()}`}
        </h2>
        <p className="mt-1 text-[0.8125rem] text-ink-muted">
          Titles and descriptions appear exactly as written to the audience you choose.
        </p>

        {notice && (
          <div className="mt-4">
            <Alert tone={noticeTone.success}>{notice}</Alert>
          </div>
        )}
        {error && (
          <div className="mt-4">
            <Alert tone="error" title="Not saved">
              {error}
            </Alert>
          </div>
        )}

        <div className="mt-5 grid gap-4">
          <Field label="Title" htmlFor="title" required>
            <Input
              id="title"
              name="title"
              required
              minLength={3}
              maxLength={160}
              defaultValue={row?.title ?? ""}
              placeholder={kind === "video" ? "Quarter 4 lesson — scales" : "Grade 2 sight-reading worksheet"}
            />
          </Field>

          <Field
            label="Description"
            htmlFor="description"
            hint="Shown under the title in the student and teacher libraries."
          >
            <Textarea
              id="description"
              name="description"
              maxLength={2000}
              rows={3}
              defaultValue={row?.description ?? ""}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Material type" htmlFor="material_type" required>
              <Select id="material_type" name="material_type" defaultValue={row?.materialType ?? materials[0].value}>
                {materials.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Category" htmlFor="category">
              <Select id="category" name="category" defaultValue={row?.category ?? ""}>
                <option value="">No category</option>
                {libraryCategories.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Level" htmlFor="level" hint="For example Grade 1, Grade 3+ or Beginner.">
              <Input
                id="level"
                name="level"
                list="library-levels"
                maxLength={60}
                defaultValue={row?.level ?? ""}
              />
              <datalist id="library-levels">
                {options.levels.map((level) => (
                  <option key={level} value={level} />
                ))}
              </datalist>
            </Field>
            <Field label="Instrument" htmlFor="instrument">
              <Input
                id="instrument"
                name="instrument"
                maxLength={60}
                defaultValue={row?.instrument ?? ""}
                placeholder="Piano, Music Theory…"
              />
            </Field>
          </div>

          <fieldset className="rounded-xl border border-line p-4">
            <legend className="px-1 text-[0.8125rem] font-semibold text-ink">Who can see it</legend>
            <div className="mt-3 grid gap-4">
              <Field label="Audience" htmlFor="audience">
                <Select id="audience" name="audience" defaultValue={row?.audience ?? "all"}>
                  <option value="all">Every student</option>
                  <option value="student">One student</option>
                  <option value="course">One course group</option>
                </Select>
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Student (for one student)" htmlFor="student_id">
                  <Select id="student_id" name="student_id" defaultValue={row?.studentId ?? ""}>
                    <option value="">Not set</option>
                    {options.students.map((student) => (
                      <option key={student.id} value={student.id}>
                        {student.fullName}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Course (for a course group)" htmlFor="course_id">
                  <Select id="course_id" name="course_id" defaultValue={row?.courseId ?? ""}>
                    <option value="">Not set</option>
                    {options.courses.map((course) => (
                      <option key={course.id} value={course.id}>
                        {course.title}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
            </div>
          </fieldset>

          {kind === "video" && (
            <Field
              label="Video link"
              htmlFor="url"
              hint="YouTube or Vimeo links are embedded safely; a direct https:// MP4 or WebM file also works. You can upload a file below instead."
            >
              <Input
                id="url"
                name="url"
                type="url"
                maxLength={2000}
                defaultValue={row?.url ?? ""}
                placeholder="https://www.youtube.com/watch?v=…"
              />
            </Field>
          )}

          {kind === "link" && (
            <Field
              label="External address"
              htmlFor="url"
              hint="Full https:// link. Only the address is shown; the site is never embedded."
            >
              <Input
                id="url"
                name="url"
                type="url"
                required
                maxLength={2000}
                defaultValue={row?.url ?? ""}
                placeholder="https://imslp.org/…"
              />
            </Field>
          )}

          <Field
            label={kind === "video" ? "Upload a video file (optional)" : "Upload the document (PDF)"}
            htmlFor="file"
            hint={
              kind === "video"
                ? "MP4 or WebM up to 50 MB. Stored privately and streamed only to authorised accounts."
                : "PDF up to 10 MB. Stored privately and served only through the authenticated download route."
            }
          >
            <input
              id="file"
              name="file"
              type="file"
              accept={kind === "video" ? "video/mp4,video/webm" : "application/pdf"}
              className="block w-full rounded-input border border-line bg-white px-3 py-2.5 text-[0.875rem] text-ink-muted file:mr-3 file:rounded-pill file:border-0 file:bg-cream file:px-3 file:py-1.5 file:text-[0.8125rem] file:font-semibold file:text-ink"
            />
            {row?.fileName && (
              <p className="type-caption mt-1">
                Current file: {row.fileName}
                {row.fileSize ? ` · ${Math.round(row.fileSize / 1024)} KB` : ""}
              </p>
            )}
          </Field>

          <Field
            label="Thumbnail (optional)"
            htmlFor="thumbnail"
            hint="PNG or JPEG up to 5 MB. Shown on library cards."
          >
            <input
              id="thumbnail"
              name="thumbnail"
              type="file"
              accept="image/png,image/jpeg"
              className="block w-full rounded-input border border-line bg-white px-3 py-2.5 text-[0.875rem] text-ink-muted file:mr-3 file:rounded-pill file:border-0 file:bg-cream file:px-3 file:py-1.5 file:text-[0.8125rem] file:font-semibold file:text-ink"
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Visibility" htmlFor="status">
              <Select id="status" name="status" defaultValue={row?.isPublished ? "published" : "draft"}>
                <option value="draft">Draft — hidden from students</option>
                <option value="published">Published — visible to its audience</option>
              </Select>
            </Field>
            <Field label="Sort order" htmlFor="sort_order" hint="Lower numbers appear first.">
              <Input
                id="sort_order"
                name="sort_order"
                type="number"
                min={0}
                max={9999}
                defaultValue={row?.sortOrder ?? 0}
              />
            </Field>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Button type="submit">Save {libraryKindLabels[kind].toLowerCase()}</Button>
          <ButtonLink href={base} variant="secondary">
            Back to library
          </ButtonLink>
        </div>
      </form>

      <div className="space-y-5">
        <div className="rounded-card border border-line bg-white p-5 shadow-warm-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 className="type-h4">Preview</h2>
            {row && (
              <Badge tone={row.archivedAt ? "outline" : row.isPublished ? "leaf" : "sun"}>
                {row.archivedAt ? "Archived" : row.isPublished ? "Published" : "Draft"}
              </Badge>
            )}
          </div>
          <p className="mt-1 text-[0.8125rem] text-ink-muted">
            {row
              ? "This is exactly what an authorised learner sees."
              : "Save the item to preview it here."}
          </p>

          {row ? (
            <div className="mt-4">
              <LibraryPreview row={row} />
            </div>
          ) : (
            <div className="mt-4 rounded-xl border border-dashed border-line bg-cream/40 px-4 py-8 text-center text-[0.8125rem] text-ink-muted">
              Nothing to preview yet.
            </div>
          )}
        </div>

        {row && (
          <div className="rounded-card border border-line bg-white p-5 shadow-warm-sm">
            <h2 className="type-h4">Publishing</h2>
            <p className="mt-1 text-[0.8125rem] text-ink-muted">
              Records are kept when unpublished. Archiving retires the item and removes
              it from every portal.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {!row.isPublished && !row.archivedAt && (
                <form action="/api/portal/admin/library" method="post">
                  <input type="hidden" name="kind" value={kind} />
                  <input type="hidden" name="id" value={row.id} />
                  <input type="hidden" name="action" value="publish" />
                  <input type="hidden" name="return_to" value={returnTo} />
                  <Button type="submit" size="sm">
                    Publish
                  </Button>
                </form>
              )}
              {row.isPublished === 1 && (
                <form action="/api/portal/admin/library" method="post">
                  <input type="hidden" name="kind" value={kind} />
                  <input type="hidden" name="id" value={row.id} />
                  <input type="hidden" name="action" value="unpublish" />
                  <input type="hidden" name="return_to" value={returnTo} />
                  <Button type="submit" size="sm" variant="secondary">
                    Unpublish
                  </Button>
                </form>
              )}
              {!row.archivedAt && (
                <form action="/api/portal/admin/library" method="post">
                  <input type="hidden" name="kind" value={kind} />
                  <input type="hidden" name="id" value={row.id} />
                  <input type="hidden" name="action" value="archive" />
                  <input type="hidden" name="return_to" value={returnTo} />
                  <Button type="submit" size="sm" variant="secondary">
                    Archive
                  </Button>
                </form>
              )}
            </div>
            <dl className="mt-5 space-y-2 text-[0.8125rem]">
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Created</dt>
                <dd className="text-ink">{formatDateTime(row.createdAt)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Last updated</dt>
                <dd className="text-ink">{row.updatedAt ? formatDateTime(row.updatedAt) : "—"}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Open in portal</dt>
                <dd className="text-ink">
                  {row.archivedAt ? "Archived" : row.isPublished ? "Visible" : "Hidden"}
                </dd>
              </div>
            </dl>
            {row.archivedAt && (
              <p className="mt-4 text-[0.8125rem] text-ink-muted">
                Archived {formatDateTime(row.archivedAt)}.{" "}
                <Link href={base} className="font-semibold text-brand-deep underline underline-offset-4">
                  Back to the library
                </Link>
                .
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function LibraryPreview({ row }: { row: LibraryRow }) {
  const embed = embedFor(row);
  const thumbnail = row.thumbnailFileId
    ? `/api/portal/files/${row.thumbnailFileId}`
    : null;

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-card border border-line bg-ink">
        {row.kind === "video" ? (
          row.fileId ? (
            <video
              controls
              preload="metadata"
              playsInline
              poster={thumbnail ?? undefined}
              className="aspect-video w-full bg-ink"
              src={`/api/portal/files/${row.fileId}`}
            />
          ) : embed ? (
            <div className="aspect-video w-full">
              <iframe
                src={embed}
                title={row.title}
                className="h-full w-full"
                allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
                referrerPolicy="strict-origin-when-cross-origin"
                sandbox="allow-scripts allow-same-origin allow-presentation"
              />
            </div>
          ) : row.url ? (
            <video
              controls
              preload="metadata"
              playsInline
              poster={thumbnail ?? undefined}
              className="aspect-video w-full bg-ink"
              src={row.url}
            />
          ) : (
            <div className="grid aspect-video place-items-center px-6 text-center text-[0.875rem] text-cream/80">
              No video file or link yet.
            </div>
          )
        ) : row.kind === "pdf" && row.fileId ? (
          <iframe
            src={`/api/portal/files/${row.fileId}`}
            title={row.title}
            className="h-[26rem] w-full bg-white"
          />
        ) : (
          <div className="grid min-h-40 place-items-center px-6 text-center text-[0.875rem] text-cream/80">
            {row.url ?? "No file or link yet."}
          </div>
        )}
      </div>

      {thumbnail && row.kind !== "video" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={thumbnail}
          alt=""
          className="max-h-40 w-full rounded-card border border-line object-cover"
        />
      )}

      <div className="flex flex-wrap gap-2">
        {row.fileId && (
          <a
            href={`/api/portal/files/${row.fileId}?download=1`}
            className="inline-flex rounded-pill border border-line bg-white px-3.5 py-1.5 text-[0.8125rem] font-semibold text-ink hover:border-brand"
          >
            Download file
          </a>
        )}
        {row.url && (
          <a
            href={row.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex rounded-pill border border-line bg-white px-3.5 py-1.5 text-[0.8125rem] font-semibold text-ink hover:border-brand"
          >
            Open source
          </a>
        )}
      </div>
    </div>
  );
}
