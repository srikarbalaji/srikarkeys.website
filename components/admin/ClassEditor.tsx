import type { AdminSessionRow, ClassFormOptions } from "@/lib/admin/classes";
import { istDateAndTime } from "@/lib/admin/classes";
import { formatDate, formatTime } from "@/lib/format";
import { Alert } from "@/components/portal/Primitives";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";

/**
 * Create/edit form for a class session.
 *
 * A session that already has attendance, or that has already started, is
 * treated as history: its schedule is shown read-only and re-sent unchanged,
 * so editing notes or a joining link can never move or re-assign a past class.
 */
export function ClassEditor({
  session,
  options,
  locked,
  notice,
  error,
}: {
  session?: AdminSessionRow;
  options: ClassFormOptions;
  locked: boolean;
  notice?: string;
  error?: string;
}) {
  const base = "/portal/admin/classes";
  const returnTo = session ? `${base}/${session.id}` : `${base}/new`;
  const when = session
    ? istDateAndTime(session.startsAt)
    : istDateAndTime(new Date(Date.now() + 86_400_000).toISOString());

  return (
    <form
      action="/api/portal/admin/classes"
      method="post"
      className="rounded-card border border-line bg-white p-5 shadow-warm-sm"
    >
      <input type="hidden" name="action" value="save" />
      {session && <input type="hidden" name="id" value={session.id} />}
      <input type="hidden" name="return_to" value={returnTo} />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="type-h4">
            {session ? "Class details" : "New class session"}
          </h2>
          <p className="mt-1 text-[0.8125rem] leading-relaxed text-ink-muted">
            Times are academy time (IST). The teacher&apos;s timetable and the student&apos;s
            class list update immediately.
          </p>
        </div>
        {session && (
          <Badge
            tone={
              session.status === "scheduled"
                ? "leaf"
                : session.status === "cancelled"
                  ? "orange"
                  : "outline"
            }
          >
            {session.status}
          </Badge>
        )}
      </div>

      {locked && (
        <div className="mt-4">
          <Alert tone="warning" title="Historical class">
            This class has already started or has attendance recorded. Course,
            teacher, student and time are locked so history cannot be rewritten.
            Topic, room and joining link can still be corrected.
          </Alert>
        </div>
      )}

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
        {locked && session ? (
          <>
            <input type="hidden" name="course_id" value={session.courseId} />
            <input type="hidden" name="student_id" value={session.studentId} />
            <input type="hidden" name="teacher_id" value={session.teacherId} />
            <input type="hidden" name="date" value={when.date} />
            <input type="hidden" name="time" value={when.time} />
            <input
              type="hidden"
              name="duration_minutes"
              value={
                Math.round(
                  (new Date(session.endsAt).getTime() - new Date(session.startsAt).getTime()) /
                    60_000,
                )
              }
            />
            <input type="hidden" name="session_type" value={session.sessionType} />
            <dl className="grid gap-3 rounded-xl border border-line bg-cream/40 p-4 text-[0.875rem] sm:grid-cols-2">
              <div>
                <dt className="text-[0.75rem] uppercase tracking-wide text-ink-muted">Course</dt>
                <dd className="font-medium text-ink">{session.courseTitle}</dd>
              </div>
              <div>
                <dt className="text-[0.75rem] uppercase tracking-wide text-ink-muted">Student</dt>
                <dd className="font-medium text-ink">{session.studentName}</dd>
              </div>
              <div>
                <dt className="text-[0.75rem] uppercase tracking-wide text-ink-muted">Teacher</dt>
                <dd className="font-medium text-ink">{session.teacherName}</dd>
              </div>
              <div>
                <dt className="text-[0.75rem] uppercase tracking-wide text-ink-muted">When</dt>
                <dd className="font-medium text-ink">
                  {formatDate(session.startsAt)} · {formatTime(session.startsAt)}–
                  {formatTime(session.endsAt)} IST
                </dd>
              </div>
            </dl>
          </>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Course" htmlFor="course_id" required>
                <Select id="course_id" name="course_id" required defaultValue={session?.courseId ?? ""}>
                  <option value="">Choose a course</option>
                  {options.courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.title} · {course.level}
                      {course.isActive ? "" : " (inactive)"}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field
                label="Student"
                htmlFor="student_id"
                required
                hint="Only students with an active enrolment in the chosen course can be scheduled."
              >
                <Select id="student_id" name="student_id" required defaultValue={session?.studentId ?? ""}>
                  <option value="">Choose a student</option>
                  {options.students.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.fullName} · {student.programme}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Teacher"
                htmlFor="teacher_id"
                required
                hint="Only a teacher assigned to that student can take the class."
              >
                <Select id="teacher_id" name="teacher_id" required defaultValue={session?.teacherId ?? ""}>
                  <option value="">Choose a teacher</option>
                  {options.teachers.map((teacher) => (
                    <option key={teacher.id} value={teacher.id}>
                      {teacher.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Session type" htmlFor="session_type">
                <Select
                  id="session_type"
                  name="session_type"
                  defaultValue={session?.sessionType ?? "regular"}
                >
                  <option value="regular">Regular class</option>
                  <option value="extra">Extra class</option>
                  <option value="reschedule">Rescheduled class</option>
                  <option value="trial">Trial lesson</option>
                </Select>
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Date" htmlFor="date" required hint="YYYY-MM-DD">
                <Input id="date" name="date" type="date" required defaultValue={when.date} />
              </Field>
              <Field label="Start time" htmlFor="time" required hint="IST, 24-hour">
                <Input id="time" name="time" type="time" required defaultValue={when.time} />
              </Field>
              <Field label="Length" htmlFor="duration_minutes" required>
                <Select
                  id="duration_minutes"
                  name="duration_minutes"
                  defaultValue={String(
                    session
                      ? Math.round(
                          (new Date(session.endsAt).getTime() -
                            new Date(session.startsAt).getTime()) /
                            60_000,
                        )
                      : 45,
                  )}
                >
                  {[30, 45, 60, 75, 90, 120].map((minutes) => (
                    <option key={minutes} value={minutes}>
                      {minutes} minutes
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
          </>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Topic" htmlFor="topic" hint="Optional. Shown to the student.">
            <Input
              id="topic"
              name="topic"
              maxLength={160}
              defaultValue={session?.topic ?? ""}
              placeholder="C major scale and hand shape"
            />
          </Field>
          <Field label="Room or location" htmlFor="location">
            <Input
              id="location"
              name="location"
              maxLength={80}
              defaultValue={session?.location ?? "Online"}
            />
          </Field>
        </div>

        <Field
          label="Meeting link"
          htmlFor="meeting_url"
          hint="Optional. Google Meet, Zoom, Microsoft Teams, Whereby or Jitsi only. https:// required."
        >
          <Input
            id="meeting_url"
            name="meeting_url"
            type="url"
            maxLength={2000}
            defaultValue={session?.meetingUrl ?? ""}
            placeholder="https://meet.google.com/…"
          />
        </Field>

        <Field
          label="Notes for the student"
          htmlFor="notes_for_student"
          hint="Optional. Visible in the student's class list."
        >
          <Textarea
            id="notes_for_student"
            name="notes_for_student"
            rows={3}
            maxLength={2000}
            defaultValue={session?.notesForStudent ?? ""}
          />
        </Field>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <Button type="submit">{session ? "Save changes" : "Create class"}</Button>
        <ButtonLink href={base} variant="secondary">
          Back to classes
        </ButtonLink>
      </div>
    </form>
  );
}
