import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdminPortal } from "@/lib/auth";
import {
  adminHomework,
  adminHomeworkAssignments,
  adminHomeworkAttachments,
  adminHomeworkLinks,
} from "@/lib/admin/homework";
import {
  EmptyState,
  PageHeader,
  Panel,
  StatTile,
} from "@/components/portal/Primitives";
import {
  HomeworkCategoryBadge,
  SubmissionBadge,
} from "@/components/portal/TeacherBadges";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { formatDate, formatDateTime, formatShortDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Homework detail · Admin Portal",
  robots: { index: false, follow: false },
};

export default async function AdminHomeworkDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminPortal();
  const { id } = await params;

  const homework = adminHomework(id);
  if (!homework) notFound();

  const assignments = adminHomeworkAssignments(homework.id);
  const attachments = adminHomeworkAttachments(homework.id);
  const links = adminHomeworkLinks(homework.id);

  return (
    <>
      <Link
        href="/portal/admin/homework"
        className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
      >
        ← Homework
      </Link>

      <div className="mt-4">
        <PageHeader
          eyebrow={homework.courseTitle}
          title={homework.title}
          description={`Set by ${homework.teacherName} · issued ${formatShortDate(
            homework.issuedOn ?? homework.createdAt,
          )} · due ${formatShortDate(homework.dueAt)} · ${homework.assignedCount} student${
            homework.assignedCount === 1 ? "" : "s"
          }`}
          actions={
            <>
              <HomeworkCategoryBadge category={homework.category} />
              <Badge tone={homework.status === "published" ? "leaf" : "outline"}>
                {homework.status === "published" ? "Published" : homework.status}
              </Badge>
            </>
          }
        />
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Assigned"
          value={homework.assignedCount}
          hint="Students with this work"
          icon="users"
          tone="peach"
        />
        <StatTile
          label="Awaiting review"
          value={homework.submittedCount}
          hint="Submitted work"
          icon="inbox"
          tone={homework.submittedCount > 0 ? "cream" : "white"}
        />
        <StatTile
          label="Reviewed"
          value={homework.reviewedCount}
          hint="Feedback completed"
          icon="attendance"
        />
        <StatTile
          label="Overdue"
          value={homework.overdueCount}
          hint="Not submitted after the due date"
          icon="calendar"
          tone={homework.overdueCount > 0 ? "cream" : "white"}
        />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <Panel title="Instructions">
            <div className="space-y-4 px-5 py-5">
              <p className="whitespace-pre-line text-[0.9375rem] leading-relaxed text-ink-muted">
                {homework.instructions}
              </p>
              {homework.studentInstructions && (
                <div className="rounded-xl border border-brand/20 bg-brand/5 px-4 py-3">
                  <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-brand-deep">
                    Note for the student
                  </p>
                  <p className="mt-1 whitespace-pre-line text-[0.875rem] leading-relaxed text-ink">
                    {homework.studentInstructions}
                  </p>
                </div>
              )}
            </div>
          </Panel>

          <Panel
            title="Students and submissions"
            description="Each student this homework was assigned to, with their current state."
          >
            {assignments.length === 0 ? (
              <div className="p-4">
                <EmptyState
                  icon="inbox"
                  title="No students assigned"
                  description="This homework has no student assignments."
                />
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {assignments.map((row) => (
                  <li key={row.id} className="px-5 py-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <Link
                          href={`/portal/admin/students/${row.studentId}`}
                          className="text-[0.9375rem] font-semibold text-ink underline decoration-transparent underline-offset-4 hover:decoration-brand"
                        >
                          {row.studentName}
                        </Link>
                        <p className="text-[0.75rem] text-ink-muted">
                          Due {formatShortDate(row.dueAt ?? homework.dueAt)}
                          {row.submittedAt
                            ? ` · submitted ${formatDateTime(row.submittedAt)}`
                            : ""}
                        </p>
                      </div>
                      <SubmissionBadge status={row.status} />
                    </div>

                    {row.submissionNote && (
                      <div className="mt-3 rounded-xl bg-cream/70 px-3 py-2.5">
                        <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-ink-muted">
                          Student note
                        </p>
                        <p className="mt-1 whitespace-pre-line text-[0.875rem] leading-relaxed text-ink">
                          {row.submissionNote}
                        </p>
                      </div>
                    )}

                    {row.submissionFileId && (
                      <p className="mt-2">
                        <a
                          href={`/api/portal/files/${row.submissionFileId}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
                        >
                          Open submitted file
                          {row.submissionFileName ? ` · ${row.submissionFileName}` : ""}
                        </a>
                      </p>
                    )}

                    {row.teacherComment ? (
                      <div className="mt-3 border-t border-line pt-3">
                        <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-ink-muted">
                          Teacher feedback
                        </p>
                        <p className="mt-1 whitespace-pre-line text-[0.875rem] leading-relaxed text-ink">
                          {row.teacherComment}
                        </p>
                        {row.reviewedAt && (
                          <p className="mt-1 text-[0.75rem] text-ink-muted">
                            {row.status === "completed" ? "Reviewed" : "Returned"}{" "}
                            {formatDateTime(row.reviewedAt)}
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="mt-3 border-t border-line pt-3 text-[0.8125rem] text-ink-muted">
                        {row.status === "submitted"
                          ? "Waiting for the teacher's review."
                          : "Waiting for the student to submit."}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div className="space-y-5">
          <Card className="p-5">
            <h2 className="type-h4">Assignment</h2>
            <dl className="mt-4 divide-y divide-line text-[0.875rem]">
              {[
                { label: "Course", value: homework.courseTitle },
                { label: "Teacher", value: homework.teacherName },
                {
                  label: "Issued",
                  value: formatDate(homework.issuedOn ?? homework.createdAt),
                },
                { label: "Due", value: formatDate(homework.dueAt) },
                { label: "Students", value: String(homework.assignedCount) },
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

          <Panel title="Attachments">
            {attachments.length === 0 && links.length === 0 ? (
              <p className="px-5 py-6 text-[0.875rem] text-ink-muted">
                No attachments or links on this assignment.
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {attachments.map((file) => (
                  <li
                    key={file.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[0.875rem] font-medium text-ink">
                        {file.name}
                      </p>
                      <p className="text-[0.75rem] text-ink-muted">
                        {Math.max(1, Math.round(file.sizeBytes / 1024))} KB
                      </p>
                    </div>
                    <a
                      href={`/api/portal/files/${file.id}`}
                      className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
                    >
                      Open
                    </a>
                  </li>
                ))}
                {links.map((link) => (
                  <li
                    key={link.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"
                  >
                    <p className="text-[0.875rem] font-medium text-ink">{link.label}</p>
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
                    >
                      Open link
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Oversight only">
            <p className="px-5 py-4 text-[0.8125rem] leading-relaxed text-ink-muted">
              Homework is set and reviewed by the teacher who owns it. Admin
              changes here would bypass that workflow, so this page is
              read-only. Use the teacher or student record to follow up.
            </p>
          </Panel>
        </div>
      </div>
    </>
  );
}
