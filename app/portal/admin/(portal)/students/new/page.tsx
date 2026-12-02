import type { Metadata } from "next";
import Link from "next/link";
import { requireAdminPortal } from "@/lib/auth";
import { listCourses, listTeacherOptions } from "@/lib/admin/accounts";
import { adminErrorMessage } from "@/lib/admin/messages";
import { Alert, PageHeader, Panel } from "@/components/portal/Primitives";
import { Card } from "@/components/ui/Card";
import { Field, Input, Select } from "@/components/ui/Field";
import { buttonClass } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "Add student · Admin Portal",
  robots: { index: false, follow: false },
};

export default async function NewStudentPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireAdminPortal();
  const { error } = await searchParams;
  const courses = listCourses();
  const teachers = listTeacherOptions();

  return (
    <>
      <Link
        href="/portal/admin/students"
        className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
      >
        ← Students
      </Link>

      <div className="mt-4">
        <PageHeader
          eyebrow="People · Students"
          title="Add a student"
          description="The account is created inactive. The invitation lets the student or parent set their own password — no password is ever sent."
        />
      </div>

      {error && (
        <div className="mt-5">
          <Alert tone="error" title="Account not created">
            {adminErrorMessage(error)}
          </Alert>
        </div>
      )}

      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card className="p-6 md:p-7">
          <form
            action="/api/portal/admin/students"
            method="post"
            className="space-y-5"
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Student full name" htmlFor="student-name" required>
                <Input
                  id="student-name"
                  name="full_name"
                  autoComplete="off"
                  maxLength={120}
                  required
                />
              </Field>
              <Field
                label="Login email"
                htmlFor="student-email"
                hint="This becomes the student's sign-in address."
                required
              >
                <Input
                  id="student-email"
                  name="email"
                  type="email"
                  autoComplete="off"
                  required
                />
              </Field>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Date of birth" htmlFor="student-dob" hint="Optional.">
                <Input id="student-dob" name="date_of_birth" type="date" />
              </Field>
              <Field
                label="Guardian name"
                htmlFor="student-guardian"
                hint="Shown on the student record."
              >
                <Input id="student-guardian" name="guardian_name" maxLength={120} />
              </Field>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                label="Course / programme"
                htmlFor="student-course"
                hint="Adds an active enrolment; more can be added later."
              >
                <Select id="student-course" name="course_id" defaultValue="">
                  <option value="">No course yet</option>
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.title} · {course.level}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Level" htmlFor="student-level" hint="Defaults to Beginner.">
                <Input
                  id="student-level"
                  name="level"
                  maxLength={40}
                  placeholder="Beginner"
                />
              </Field>
            </div>

            <Field
              label="Assigned teacher"
              htmlFor="student-teacher"
              hint="The teacher can only see students assigned to them."
            >
              <Select id="student-teacher" name="teacher_id" defaultValue="">
                <option value="">Assign later</option>
                {teachers.map((teacher) => (
                  <option key={teacher.id} value={teacher.id}>
                    {teacher.name}
                  </option>
                ))}
              </Select>
            </Field>

            <Field
              label="Parent / guardian email"
              htmlFor="student-parent"
              hint="Optional. An existing parent account is linked; otherwise a parent account and invitation are created."
            >
              <Input
                id="student-parent"
                name="parent_email"
                type="email"
                autoComplete="off"
              />
            </Field>

            <fieldset className="rounded-xl border border-line bg-cream/50 p-4">
              <legend className="px-1 text-[0.8125rem] font-semibold text-ink">
                Invitation delivery
              </legend>
              <div className="mt-2 space-y-2.5">
                <label className="flex items-start gap-2.5 text-[0.875rem] text-ink-muted">
                  <input
                    type="radio"
                    name="mode"
                    value="link"
                    defaultChecked
                    className="mt-0.5 h-4 w-4 accent-brand"
                  />
                  <span>
                    <span className="font-medium text-ink">Copy invitation link</span>{" "}
                    — shown once, works without email delivery.
                  </span>
                </label>
                <label className="flex items-start gap-2.5 text-[0.875rem] text-ink-muted">
                  <input
                    type="radio"
                    name="mode"
                    value="email"
                    className="mt-0.5 h-4 w-4 accent-brand"
                  />
                  <span>
                    <span className="font-medium text-ink">Email invitation</span> —
                    requires a verified sender; the link is still available if
                    delivery is not configured.
                  </span>
                </label>
              </div>
            </fieldset>

            <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
              <button type="submit" className={buttonClass("primary", "md")}>
                Create student account
              </button>
              <Link
                href="/portal/admin/students"
                className="text-[0.875rem] font-semibold text-ink-muted hover:text-ink"
              >
                Cancel
              </Link>
            </div>
          </form>
        </Card>

        <div className="space-y-4">
          <Panel title="What happens next">
            <ol className="space-y-3 px-5 py-5 text-[0.875rem] leading-relaxed text-ink-muted">
              {[
                "The account is created inactive with no usable password.",
                "A single-use invitation is generated and stored only as a hash.",
                "You copy the link or send the email, then share it privately.",
                "The student or parent chooses a password and the account activates.",
              ].map((step, index) => (
                <li key={step} className="flex gap-3">
                  <span className="mt-0.5 grid h-6 w-6 flex-none place-items-center rounded-full border border-line bg-white font-display text-[0.75rem] font-semibold text-brand-deep">
                    {index + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
          </Panel>

          <Panel title="Email delivery">
            <p className="px-5 py-5 text-[0.8125rem] leading-relaxed text-ink-muted">
              Email invitations need RESEND_API_KEY and a verified sender domain.
              Until those are configured the system reports “Email not
              configured” and the Copy link option still works.
            </p>
          </Panel>
        </div>
      </div>
    </>
  );
}
