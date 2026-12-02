import Link from "next/link";
import {
  announcementAudiences,
  announcementRecipients,
  type AnnouncementRow,
} from "@/lib/admin/announcements";
import { Alert } from "@/components/portal/Primitives";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { formatDateTime } from "@/lib/format";

/**
 * Create/edit form for an announcement. The audience select is resolved on
 * the server into real recipients; the page only presents the choices.
 */
export function AnnouncementEditor({
  row,
  students,
  courses,
  notice,
  error,
}: {
  row?: AnnouncementRow;
  students: { id: string; fullName: string }[];
  courses: { id: string; title: string }[];
  notice?: string;
  error?: string;
}) {
  const returnTo = row ? `/portal/admin/announcements/${row.id}` : "/portal/admin/announcements/new";
  const recipients = row ? announcementRecipients(row).length : 0;

  return (
    <div className="mt-6 grid gap-5 xl:grid-cols-[1.25fr_1fr]">
      <form
        action="/api/portal/admin/announcements"
        method="post"
        className="rounded-card border border-line bg-white p-5 shadow-warm-sm"
      >
        {row && <input type="hidden" name="id" value={row.id} />}
        <input type="hidden" name="action" value="save" />
        <input type="hidden" name="return_to" value={returnTo} />

        <h2 className="type-h4">{row ? "Edit notice" : "New notice"}</h2>
        <p className="mt-1 text-[0.8125rem] text-ink-muted">
          Publishing delivers an in-app notification to every account in the audience.
        </p>

        {notice && (
          <div className="mt-4">
            <Alert tone="success">{notice}</Alert>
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
              placeholder="Recital rehearsal moved to Saturday"
            />
          </Field>

          <Field label="Notice" htmlFor="body" required hint="Line breaks are preserved.">
            <Textarea
              id="body"
              name="body"
              required
              minLength={5}
              maxLength={6000}
              rows={7}
              defaultValue={row?.body ?? ""}
            />
          </Field>

          <fieldset className="rounded-xl border border-line p-4">
            <legend className="px-1 text-[0.8125rem] font-semibold text-ink">Audience</legend>
            <div className="mt-3 grid gap-4">
              <Field label="Who receives it" htmlFor="audience">
                <Select id="audience" name="audience" defaultValue={row?.audience ?? "all"}>
                  {announcementAudiences.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <p className="type-caption">
                {announcementAudiences.map((option) => option.hint).join(" ")}
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Student (for one student)" htmlFor="student_id">
                  <Select id="student_id" name="student_id" defaultValue={row?.studentId ?? ""}>
                    <option value="">Not set</option>
                    {students.map((student) => (
                      <option key={student.id} value={student.id}>
                        {student.fullName}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Course group" htmlFor="course_id">
                  <Select id="course_id" name="course_id" defaultValue={row?.courseId ?? ""}>
                    <option value="">Not set</option>
                    {courses.map((course) => (
                      <option key={course.id} value={course.id}>
                        {course.title}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
            </div>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Status" htmlFor="status">
              <Select id="status" name="status" defaultValue={row?.status === "published" ? "published" : "draft"}>
                <option value="draft">Draft — not delivered</option>
                <option value="published">Published — delivered now</option>
              </Select>
            </Field>
            <Field label="Expires after (optional)" htmlFor="expires_at" hint="Hidden automatically at 23:59 IST on this date.">
              <Input
                id="expires_at"
                name="expires_at"
                type="date"
                defaultValue={row?.expiresAt ? row.expiresAt.slice(0, 10) : ""}
              />
            </Field>
          </div>

          <label htmlFor="pinned" className="flex items-start gap-3 text-[0.9375rem]">
            <input
              id="pinned"
              name="pinned"
              type="checkbox"
              defaultChecked={row?.pinned === 1}
              className="mt-1 h-[1.15rem] w-[1.15rem] flex-none rounded-[6px] border border-line accent-brand"
            />
            <span className="text-ink-muted">Pin to the top of the announcements list.</span>
          </label>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Button type="submit">Save notice</Button>
          <ButtonLink href="/portal/admin/announcements" variant="secondary">
            Back to announcements
          </ButtonLink>
        </div>
      </form>

      <div className="space-y-5">
        <div className="rounded-card border border-line bg-white p-5 shadow-warm-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 className="type-h4">Delivery</h2>
            {row && (
              <Badge tone={row.status === "published" ? "leaf" : row.status === "archived" ? "outline" : "sun"}>
                {row.status === "published" ? "Published" : row.status === "archived" ? "Archived" : "Draft"}
              </Badge>
            )}
          </div>
          {row ? (
            <dl className="mt-4 space-y-2 text-[0.8125rem]">
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Recipients</dt>
                <dd className="font-semibold text-ink">{recipients} account{recipients === 1 ? "" : "s"}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">First published</dt>
                <dd className="text-ink">{formatDateTime(row.publishedAt)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Last updated</dt>
                <dd className="text-ink">{row.updatedAt ? formatDateTime(row.updatedAt) : "—"}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Expires</dt>
                <dd className="text-ink">{row.expiresAt ? formatDateTime(row.expiresAt) : "Never"}</dd>
              </div>
            </dl>
          ) : (
            <p className="mt-3 text-[0.8125rem] text-ink-muted">
              Save the notice to see who it will reach.
            </p>
          )}
        </div>

        {row && (
          <div className="rounded-card border border-line bg-white p-5 shadow-warm-sm">
            <h2 className="type-h4">Publishing</h2>
            <p className="mt-1 text-[0.8125rem] text-ink-muted">
              Unpublishing or archiving removes the notification from every recipient.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {row.status !== "published" && row.status !== "archived" && (
                <form action="/api/portal/admin/announcements" method="post">
                  <input type="hidden" name="id" value={row.id} />
                  <input type="hidden" name="action" value="publish" />
                  <input type="hidden" name="return_to" value={returnTo} />
                  <Button type="submit" size="sm">
                    Publish now
                  </Button>
                </form>
              )}
              {row.status === "published" && (
                <form action="/api/portal/admin/announcements" method="post">
                  <input type="hidden" name="id" value={row.id} />
                  <input type="hidden" name="action" value="unpublish" />
                  <input type="hidden" name="return_to" value={returnTo} />
                  <Button type="submit" size="sm" variant="secondary">
                    Unpublish
                  </Button>
                </form>
              )}
              {row.status !== "archived" && (
                <form action="/api/portal/admin/announcements" method="post">
                  <input type="hidden" name="id" value={row.id} />
                  <input type="hidden" name="action" value="archive" />
                  <input type="hidden" name="return_to" value={returnTo} />
                  <Button type="submit" size="sm" variant="secondary">
                    Archive
                  </Button>
                </form>
              )}
            </div>
          </div>
        )}

        <div className="rounded-card border border-line bg-cream/50 p-5 text-[0.8125rem] leading-relaxed text-ink-muted">
          There is no scheduler in this application, so a notice is either a draft or
          published immediately. Use the expiry date to retire a notice automatically.
          <Link
            href="/portal/admin/audit"
            className="mt-2 block font-semibold text-brand-deep underline underline-offset-4"
          >
            Every delivery is recorded in the audit log
          </Link>
          .
        </div>
      </div>
    </div>
  );
}
