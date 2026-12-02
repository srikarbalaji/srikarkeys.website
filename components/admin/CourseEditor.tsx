import type { AdminCourseRow } from "@/lib/admin/courses";
import { Alert } from "@/components/portal/Primitives";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";

/**
 * Create/edit form for an academy course.
 *
 * One form for both modes so the fields and validation stay identical. Every
 * value is re-validated server-side by saveCourse(); this form only improves
 * the experience.
 */
export function CourseEditor({
  course,
  levels,
  notice,
  error,
}: {
  course?: AdminCourseRow;
  levels: string[];
  notice?: string;
  error?: string;
}) {
  const base = "/portal/admin/courses";
  const returnTo = course ? `${base}/${course.id}` : `${base}/new`;

  return (
    <form
      action="/api/portal/admin/courses"
      method="post"
      className="rounded-card border border-line bg-white p-5 shadow-warm-sm"
    >
      <input type="hidden" name="action" value="save" />
      {course && <input type="hidden" name="id" value={course.id} />}
      <input type="hidden" name="return_to" value={returnTo} />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="type-h4">
            {course ? "Course details" : "New course"}
          </h2>
          <p className="mt-1 text-[0.8125rem] leading-relaxed text-ink-muted">
            {course
              ? "Changes apply to the public course list and to new enrolments. Existing students and classes are untouched."
              : "The course is added to the academy catalogue. Students are enrolled separately from their record."}
          </p>
        </div>
        {course && (
          <Badge tone={course.isActive ? "leaf" : "outline"}>
            {course.isActive ? "Active" : "Inactive"}
          </Badge>
        )}
      </div>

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
        <Field label="Course title" htmlFor="title" required>
          <Input
            id="title"
            name="title"
            required
            minLength={3}
            maxLength={160}
            defaultValue={course?.title ?? ""}
            placeholder="Piano Foundations"
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Level" htmlFor="level" required hint="For example Beginner, Grade 2 or All levels.">
            <Input
              id="level"
              name="level"
              required
              minLength={2}
              maxLength={60}
              list="course-levels"
              defaultValue={course?.level ?? ""}
            />
            <datalist id="course-levels">
              {levels.map((level) => (
                <option key={level} value={level} />
              ))}
            </datalist>
          </Field>
          <Field label="Instrument" htmlFor="instrument" hint="Optional. Piano, Keyboard, Music Theory…">
            <Input
              id="instrument"
              name="instrument"
              maxLength={60}
              defaultValue={course?.instrument ?? ""}
            />
          </Field>
        </div>

        <Field
          label="Description"
          htmlFor="description"
          hint="Shown on the public course list and in the admin catalogue."
        >
          <Textarea
            id="description"
            name="description"
            rows={3}
            maxLength={2000}
            defaultValue={course?.description ?? ""}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Lesson length" htmlFor="duration_minutes" required hint="Minutes.">
            <Input
              id="duration_minutes"
              name="duration_minutes"
              type="number"
              min={15}
              max={240}
              step={15}
              required
              defaultValue={course?.durationMinutes ?? 45}
            />
          </Field>
          <Field label="Monthly fee" htmlFor="fee_rupees" required hint="In rupees, stored as paise.">
            <Input
              id="fee_rupees"
              name="fee_rupees"
              type="number"
              min={0}
              max={1000000}
              step="0.01"
              required
              defaultValue={course ? course.feePaise / 100 : 0}
            />
          </Field>
          <Field label="Sort order" htmlFor="sort_order" hint="Lower numbers appear first.">
            <Input
              id="sort_order"
              name="sort_order"
              type="number"
              min={0}
              max={9999}
              defaultValue={course?.sortOrder ?? 0}
            />
          </Field>
        </div>

        <Field
          label="Status"
          htmlFor="status"
          hint="Inactive courses stay in the database and keep their history, but are hidden from the public catalogue and new enrolments."
        >
          <Select id="status" name="status" defaultValue={course?.isActive === 0 ? "inactive" : "active"}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Select>
        </Field>

        {course && (
          <p className="text-[0.75rem] text-ink-muted">
            Public address segment: <span className="font-mono text-ink">/courses/{course.slug}</span>
          </p>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <Button type="submit">{course ? "Save changes" : "Create course"}</Button>
        <ButtonLink href={base} variant="secondary">
          Back to courses
        </ButtonLink>
      </div>
    </form>
  );
}
