import type { Metadata } from "next";
import Link from "next/link";
import { requireTeacherPortal } from "@/lib/auth";
import { Alert, PageHeader, Panel } from "@/components/portal/Primitives";
import { Badge } from "@/components/ui/Badge";
import { buttonClass } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { uploadGuidance } from "@/lib/portal/teacher-writes";
import { teacherCourses } from "@/lib/portal/teacher-data";
import {
  homeworkCategories,
  teacherErrorMessage,
} from "@/lib/portal/teacher-messages";

export const metadata: Metadata = {
  title: "New homework · Teacher Portal",
  robots: { index: false, follow: false },
};

const DAY = 24 * 60 * 60 * 1000;

function istDatePlus(days: number): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(Date.now() + days * DAY));
}

export default async function NewHomeworkPage({
  searchParams,
}: {
  searchParams: Promise<{ student?: string; error?: string }>;
}) {
  const { teacher, students } = await requireTeacherPortal();
  const { student, error } = await searchParams;
  const courses = teacherCourses(teacher.id);
  const preselected = students.find((entry) => entry.id === student)?.id ?? "";

  return (
    <>
      <Link
        href="/portal/teacher/homework"
        className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
      >
        ← Homework
      </Link>

      <div className="mt-4">
        <PageHeader
          eyebrow="Teaching"
          title="New homework"
          description="Assign work to one or more of your students. It is published to their portal as soon as it is saved."
        />
      </div>

      {error && (
        <div className="mt-5">
          <Alert tone="error" title="Homework not saved">
            {teacherErrorMessage(error)}
          </Alert>
        </div>
      )}

      {students.length === 0 ? (
        <div className="mt-6">
          <Alert tone="warning" title="No students assigned">
            The academy has not assigned any students to your account yet, so
            homework cannot be set. Contact the office.
          </Alert>
        </div>
      ) : courses.length === 0 ? (
        <div className="mt-6">
          <Alert tone="warning" title="No course available">
            Homework is attached to a course, and none are linked to your
            teaching yet. Contact the academy office.
          </Alert>
        </div>
      ) : (
        <form
          action="/api/portal/teacher/homework"
          method="post"
          encType="multipart/form-data"
          className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]"
        >
          <input type="hidden" name="return_to" value="/portal/teacher/homework/new" />

          <div className="space-y-5">
            <Panel title="Assignment">
              <div className="space-y-4 px-5 py-5">
                <Field label="Title" htmlFor="hw-title" required>
                  <Input
                    id="hw-title"
                    name="title"
                    maxLength={140}
                    required
                    placeholder="For example: C major scale, hands separately"
                  />
                </Field>

                <Field
                  label="Instructions"
                  htmlFor="hw-instructions"
                  hint="What to practise, how, and what to bring to the next class."
                  required
                >
                  <Textarea
                    id="hw-instructions"
                    name="instructions"
                    rows={6}
                    maxLength={5000}
                    required
                    placeholder="Two octaves, slow and even. Three rounds per hand with the metronome at 60."
                  />
                </Field>

                <Field
                  label="Note for the student"
                  htmlFor="hw-student-note"
                  hint="Optional short note shown in a highlighted box on the assignment."
                >
                  <Textarea
                    id="hw-student-note"
                    name="student_instructions"
                    rows={3}
                    maxLength={2000}
                    placeholder="Slow and even — no need to push the tempo yet."
                  />
                </Field>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Course" htmlFor="hw-course" required>
                    <Select id="hw-course" name="course_id" required defaultValue="">
                      <option value="" disabled>
                        Choose a course
                      </option>
                      {courses.map((course) => (
                        <option key={course.id} value={course.id}>
                          {course.title} · {course.level}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Type of work" htmlFor="hw-category">
                    <Select id="hw-category" name="category" defaultValue="">
                      {homeworkCategories.map((entry) => (
                        <option key={entry.key || "general"} value={entry.key}>
                          {entry.label}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>
              </div>
            </Panel>

            <Panel title="Students" description="Only students assigned to you are listed.">
              <div className="space-y-2 px-5 py-5">
                {students.map((entry) => (
                  <label
                    key={entry.id}
                    className="flex items-start gap-3 rounded-xl border border-line px-3 py-2.5 text-[0.875rem]"
                  >
                    <input
                      type="checkbox"
                      name="student_ids"
                      value={entry.id}
                      defaultChecked={preselected === entry.id}
                      className="mt-0.5 h-4 w-4 rounded border-line accent-brand"
                    />
                    <span>
                      <span className="font-medium text-ink">{entry.fullName}</span>
                      <span className="block text-[0.75rem] text-ink-muted">
                        {entry.programme} · {entry.level}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            </Panel>
          </div>

          <div className="space-y-5">
            <Panel title="Schedule">
              <div className="space-y-4 px-5 py-5">
                <Field label="Issue date" htmlFor="hw-issued" required>
                  <Input
                    id="hw-issued"
                    name="issued_on"
                    type="date"
                    defaultValue={istDatePlus(0)}
                    required
                  />
                </Field>
                <Field
                  label="Due date"
                  htmlFor="hw-due"
                  hint="The assignment is due by the end of this day, India time."
                  required
                >
                  <Input
                    id="hw-due"
                    name="due_on"
                    type="date"
                    defaultValue={istDatePlus(7)}
                    required
                  />
                </Field>
              </div>
            </Panel>

            <Panel title="Attachments" description="Optional.">
              <div className="space-y-3 px-5 py-5">
                <label className="block">
                  <span className="text-[0.8125rem] font-semibold text-ink">
                    Files
                  </span>
                  <input
                    type="file"
                    name="files"
                    multiple
                    accept=".pdf,.png,.jpg,.jpeg,.mp3,.m4a,.mp4,.webm"
                    className="mt-1.5 block w-full text-[0.8125rem] text-ink-muted file:mr-3 file:rounded-pill file:border-0 file:bg-brand/10 file:px-3 file:py-1.5 file:text-[0.75rem] file:font-semibold file:text-brand-deep"
                  />
                  <span className="mt-1 block text-[0.75rem] leading-relaxed text-ink-muted">
                    {uploadGuidance} Files are private: only you, the assigned
                    students, their parents and the academy can open them.
                  </span>
                </label>
                <p className="rounded-xl bg-cream/70 px-3 py-2 text-[0.75rem] leading-relaxed text-ink-muted">
                  You can also refer students to material already in the Video
                  Library and Learning Resources.
                </p>
              </div>
            </Panel>

            <div className="flex flex-wrap items-center gap-2">
              <button type="submit" className={buttonClass("primary", "md")}>
                Publish homework
              </button>
              <Link
                href="/portal/teacher/homework"
                className={buttonClass("ghost", "md")}
              >
                Cancel
              </Link>
            </div>
            <p className="flex items-center gap-2 text-[0.75rem] text-ink-muted">
              <Badge tone="leaf">Visible on save</Badge>
              Students and linked parents can see it immediately.
            </p>
          </div>
        </form>
      )}
    </>
  );
}
