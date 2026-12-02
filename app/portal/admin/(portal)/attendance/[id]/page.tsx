import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdminPortal } from "@/lib/auth";
import { adminAttendanceSession } from "@/lib/admin/attendance";
import { adminErrorMessage } from "@/lib/admin/messages";
import { Alert, PageHeader, Panel } from "@/components/portal/Primitives";
import { AttendanceBadge } from "@/components/portal/TeacherBadges";
import { Card } from "@/components/ui/Card";
import { buttonClass } from "@/components/ui/Button";
import { formatDate, formatDateTime, formatTime } from "@/lib/format";

export const metadata: Metadata = {
  title: "Attendance record · Admin Portal",
  robots: { index: false, follow: false },
};

const statusOptions = [
  { value: "present", label: "Present", hint: "Attended the full class" },
  { value: "late", label: "Late", hint: "Joined after the start time" },
  { value: "absent", label: "Absent", hint: "Did not attend" },
  { value: "excused", label: "Excused", hint: "Absence agreed in advance" },
];

export default async function AdminAttendanceDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  await requireAdminPortal();
  const { id } = await params;
  const query = await searchParams;

  const record = adminAttendanceSession(id);
  if (!record) notFound();

  const started = new Date(record.startsAt).getTime() <= Date.now();
  const cancelled = record.sessionStatus === "cancelled";
  const canMark = started && !cancelled;
  const returnTo = `/portal/admin/attendance/${record.sessionId}`;

  return (
    <>
      <Link
        href="/portal/admin/attendance"
        className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
      >
        ← Attendance
      </Link>

      <div className="mt-4">
        <PageHeader
          eyebrow={record.courseTitle}
          title={record.studentName}
          description={`${formatDate(record.startsAt)} · ${formatTime(
            record.startsAt,
          )}–${formatTime(record.endsAt)} · ${record.teacherName}`}
          actions={<AttendanceBadge status={record.attendanceStatus} />}
        />
      </div>

      {query.saved === "marked" && (
        <div className="mt-5">
          <Alert tone="success" title="Attendance marked">
            The record is saved and now appears in the student&apos;s and
            parent&apos;s attendance history.
          </Alert>
        </div>
      )}
      {query.saved === "corrected" && (
        <div className="mt-5">
          <Alert tone="success" title="Attendance corrected">
            The change was recorded against your account. The previous mark is
            kept in the audit log.
          </Alert>
        </div>
      )}
      {query.error && (
        <div className="mt-5">
          <Alert tone="error" title="Attendance not saved">
            {adminErrorMessage(query.error)}
          </Alert>
        </div>
      )}

      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          {cancelled ? (
            <Alert tone="warning" title="This class was cancelled">
              A cancelled class is never marked. Restore it from the{" "}
              <Link
                href={`/portal/admin/classes/${record.sessionId}`}
                className="font-semibold underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
              >
                class record
              </Link>{" "}
              if it went ahead.
            </Alert>
          ) : !started ? (
            <Alert tone="info" title="This class has not started yet">
              Attendance can be marked once the class has begun. The teacher
              marks it from their own portal, or you can mark it here afterwards.
            </Alert>
          ) : (
            <Panel
              title={record.attendanceId ? "Correct attendance" : "Mark attendance"}
              description="One record per class and student. A correction keeps the previous mark in the audit log."
            >
              <form
                action="/api/portal/admin/attendance"
                method="post"
                className="space-y-5 px-5 py-5"
              >
                <input type="hidden" name="session_id" value={record.sessionId} />
                <input type="hidden" name="return_to" value={returnTo} />

                <fieldset>
                  <legend className="text-[0.8125rem] font-semibold text-ink">
                    Status
                  </legend>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {statusOptions.map((option) => (
                      <label
                        key={option.value}
                        className="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-white px-3 py-2.5 text-[0.875rem] transition-colors hover:border-brand/50"
                      >
                        <input
                          type="radio"
                          name="status"
                          value={option.value}
                          defaultChecked={
                            (record.attendanceStatus ?? "present") === option.value
                          }
                          className="mt-0.5 h-4 w-4 accent-brand"
                        />
                        <span>
                          <span className="font-medium text-ink">{option.label}</span>
                          <span className="block text-[0.75rem] text-ink-muted">
                            {option.hint}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <label className="block">
                  <span className="text-[0.8125rem] font-semibold text-ink">
                    Note for the record (optional)
                  </span>
                  <textarea
                    name="note"
                    rows={2}
                    maxLength={500}
                    defaultValue={record.note ?? ""}
                    placeholder="For example: joined eight minutes late."
                    className="mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2 text-[0.875rem] text-ink shadow-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                  />
                  <span className="mt-1 block text-[0.75rem] text-ink-muted">
                    Visible to the student, their linked parent and the teacher.
                  </span>
                </label>

                {record.markedAt && (
                  <p className="rounded-xl bg-cream/70 px-3 py-2 text-[0.75rem] text-ink-muted">
                    First marked {formatDateTime(record.markedAt)}
                    {record.markedBy ? ` by ${record.markedBy}` : ""}.
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
                  <button type="submit" className={buttonClass("primary", "md")}>
                    {record.attendanceId ? "Save correction" : "Save attendance"}
                  </button>
                  <Link
                    href="/portal/admin/attendance"
                    className={buttonClass("ghost", "md")}
                  >
                    Cancel
                  </Link>
                </div>
              </form>
            </Panel>
          )}
        </div>

        <div className="space-y-5">
          <Card className="p-5">
            <h2 className="type-h4">Class record</h2>
            <dl className="mt-4 divide-y divide-line text-[0.875rem]">
              {[
                { label: "Student", value: record.studentName },
                { label: "Course", value: record.courseTitle },
                { label: "Teacher", value: record.teacherName },
                { label: "Date", value: formatDate(record.startsAt) },
                {
                  label: "Time",
                  value: `${formatTime(record.startsAt)}–${formatTime(record.endsAt)}`,
                },
                { label: "Location", value: record.location },
                { label: "Class status", value: record.sessionStatus },
                { label: "Topic", value: record.topic ?? "—" },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-baseline justify-between gap-4 py-2.5"
                >
                  <dt className="text-[0.8125rem] text-ink-muted">{row.label}</dt>
                  <dd className="text-right font-medium text-ink">{row.value}</dd>
                </div>
              ))}
            </dl>
          </Card>

          <Panel title="Related records">
            <div className="space-y-3 px-5 py-4 text-[0.8125rem] leading-relaxed">
              <Link
                href={`/portal/admin/classes/${record.sessionId}`}
                className="block font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
              >
                Class session →
              </Link>
              <p className="text-ink-muted">
                Schedule, teacher and joining link are managed on the class
                record. Attendance is kept here so history stays accurate.
              </p>
              <Link
                href={`/portal/admin/students/${record.studentId}`}
                className="block font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
              >
                Student record →
              </Link>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
