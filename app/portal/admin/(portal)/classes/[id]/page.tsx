import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdminPortal } from "@/lib/auth";
import {
  adminSession,
  classFormOptions,
  sessionAttendance,
  sessionIsHistorical,
} from "@/lib/admin/classes";
import { adminErrorMessage } from "@/lib/admin/messages";
import { Alert, PageHeader, Panel } from "@/components/portal/Primitives";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { ClassEditor } from "@/components/admin/ClassEditor";
import { formatDateTime } from "@/lib/format";

export const metadata: Metadata = {
  title: "Class · Admin Portal",
  robots: { index: false, follow: false },
};

const attendanceTone = {
  present: "leaf",
  late: "sun",
  excused: "peach",
  absent: "orange",
} as const;

export default async function ClassDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; saved?: string; cancelled?: string; restored?: string }>;
}) {
  await requireAdminPortal();
  const { id } = await params;
  const query = await searchParams;

  const session = adminSession(id);
  if (!session) notFound();

  const attendance = sessionAttendance(session.id);
  const locked = sessionIsHistorical(session);

  const notice =
    query.saved === "1"
      ? "Your changes are saved."
      : query.cancelled === "1"
        ? "The class is cancelled. It stays in the record and no longer appears as an upcoming class."
        : query.restored === "1"
          ? "The class is scheduled again."
          : undefined;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2 text-[0.8125rem] text-ink-muted">
        <Link href="/portal/admin/classes" className="hover:text-ink">
          Classes
        </Link>
        <span aria-hidden>/</span>
        <span className="truncate text-ink">
          {session.studentName} · {formatDateTime(session.startsAt)}
        </span>
      </div>

      <PageHeader
        eyebrow="Teaching"
        title={`${session.courseTitle} · ${session.studentName}`}
        description={`Taught by ${session.teacherName}. ${session.attendanceCount > 0 ? "Attendance is recorded for this class." : "Attendance is not recorded yet."}`}
        actions={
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
        }
      />

      {notice && (
        <div className="mt-5">
          <Alert tone="success" title="Saved">
            {notice}
          </Alert>
        </div>
      )}
      {query.error && (
        <div className="mt-5">
          <Alert tone="error" title="Action not completed">
            {adminErrorMessage(query.error)}
          </Alert>
        </div>
      )}

      {session.cancellationReason && (
        <div className="mt-5">
          <Alert tone="warning" title="Cancellation reason">
            {session.cancellationReason}
          </Alert>
        </div>
      )}

      <div className="mt-6 grid gap-5 xl:grid-cols-[1.3fr_1fr]">
        <ClassEditor
          session={session}
          options={classFormOptions()}
          locked={locked}
          error={query.error ? adminErrorMessage(query.error) : undefined}
        />

        <div className="space-y-5">
          <Panel
            title="Attendance"
            description="Marked by the teacher from the teacher portal. This screen never edits or clears it."
          >
            {attendance.length === 0 ? (
              <p className="px-5 py-6 text-[0.875rem] leading-relaxed text-ink-muted">
                No attendance has been marked. Once it is, this class becomes
                historical and its schedule can no longer be changed.
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {attendance.map((row) => (
                  <li key={row.id} className="px-5 py-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[0.875rem] font-semibold text-ink">
                        {row.studentName}
                      </span>
                      <Badge tone={attendanceTone[row.status as keyof typeof attendanceTone] ?? "outline"}>
                        {row.status}
                      </Badge>
                    </div>
                    <p className="mt-1 text-[0.75rem] text-ink-muted">
                      Marked by {row.markedBy} · {formatDateTime(row.markedAt)}
                    </p>
                    {row.note && (
                      <p className="mt-1 text-[0.8125rem] text-ink-muted">{row.note}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          {session.status === "cancelled" ? (
            <Panel
              title="Restore this class"
              description="Only a cancelled class with no attendance can be restored."
            >
              <form action="/api/portal/admin/classes" method="post" className="px-5 py-5">
                <input type="hidden" name="action" value="restore" />
                <input type="hidden" name="id" value={session.id} />
                <input
                  type="hidden"
                  name="return_to"
                  value={`/portal/admin/classes/${session.id}`}
                />
                <Button type="submit" variant="secondary" size="sm">
                  Restore to scheduled
                </Button>
              </form>
            </Panel>
          ) : (
            <Panel
              title="Cancel this class"
              description="Cancelling keeps the record and blocks the joining link. A class with attendance cannot be cancelled."
            >
              <form
                action="/api/portal/admin/classes"
                method="post"
                className="space-y-3 px-5 py-5"
              >
                <input type="hidden" name="action" value="cancel" />
                <input type="hidden" name="id" value={session.id} />
                <input
                  type="hidden"
                  name="return_to"
                  value={`/portal/admin/classes/${session.id}`}
                />
                <label htmlFor="reason" className="block text-[0.8125rem] font-semibold text-ink">
                  Reason (shown to the family)
                </label>
                <Input
                  id="reason"
                  name="reason"
                  required
                  minLength={5}
                  maxLength={500}
                  placeholder="For example: teacher unavailable, class moved to Friday."
                />
                <Button
                  type="submit"
                  variant="secondary"
                  size="sm"
                  disabled={session.attendanceCount > 0 || session.status !== "scheduled"}
                >
                  Cancel class
                </Button>
                {session.attendanceCount > 0 && (
                  <p className="text-[0.75rem] text-ink-muted">
                    Attendance exists, so this class can no longer be cancelled.
                  </p>
                )}
              </form>
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}
