import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireTeacherPortal } from "@/lib/auth";
import {
  Alert,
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
import {
  homeworkAttachments,
  homeworkLinks,
  homeworkSubmissions,
  teacherHomework,
} from "@/lib/portal/teacher-data";
import { teacherErrorMessage } from "@/lib/portal/teacher-messages";

export const metadata: Metadata = {
  title: "Homework detail · Teacher Portal",
  robots: { index: false, follow: false },
};

export default async function TeacherHomeworkPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string; reviewed?: string; error?: string }>;
}) {
  const { teacher } = await requireTeacherPortal();
  const { id } = await params;
  const query = await searchParams;

  // Ownership is part of the query: another teacher's homework does not exist.
  const homework = teacherHomework(teacher.id, id);
  if (!homework) notFound();

  const submissions = homeworkSubmissions(teacher.id, homework.id);
  const attachments = homeworkAttachments(teacher.id, homework.id);
  const links = homeworkLinks(teacher.id, homework.id);
  const returnTo = `/portal/teacher/homework/${homework.id}`;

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
          eyebrow={homework.courseTitle}
          title={homework.title}
          description={`Issued ${formatShortDate(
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

      {query.created === "1" && (
        <div className="mt-5">
          <Alert tone="success" title="Homework published">
            It is now visible to the assigned students and their linked parents.
          </Alert>
        </div>
      )}
      {query.reviewed === "1" && (
        <div className="mt-5">
          <Alert tone="success" title="Submission reviewed">
            Your feedback is visible to the student and their linked parent.
          </Alert>
        </div>
      )}
      {query.reviewed === "returned" && (
        <div className="mt-5">
          <Alert tone="warning" title="Returned for rework">
            The student can see your comment and submit again.
          </Alert>
        </div>
      )}
      {query.error && (
        <div className="mt-5">
          <Alert tone="error" title="Review not saved">
            {teacherErrorMessage(query.error)}
          </Alert>
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Assigned"
          value={homework.assignedCount}
          hint="Your students"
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
            title="Student submissions"
            description="Only the students this homework was assigned to appear here."
          >
            {submissions.length === 0 ? (
              <div className="p-4">
                <EmptyState
                  icon="inbox"
                  title="No submissions yet"
                  description="Student work appears here as soon as it is submitted."
                />
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {submissions.map((row) => (
                  <li key={row.id} className="px-5 py-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <Link
                          href={`/portal/teacher/students/${row.studentId}`}
                          className="text-[0.9375rem] font-semibold text-ink underline decoration-line underline-offset-4 hover:decoration-brand"
                        >
                          {row.studentName}
                        </Link>
                        <p className="text-[0.75rem] text-ink-muted">
                          Due {formatShortDate(row.dueAt)}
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
                        {row.submissionFileSize && (
                          <span className="ml-2 text-[0.75rem] text-ink-muted">
                            {Math.max(1, Math.round(row.submissionFileSize / 1024))} KB
                          </span>
                        )}
                      </p>
                    )}

                    {row.status === "submitted" ? (
                      <form
                        action={`/api/portal/teacher/submissions/${row.id}`}
                        method="post"
                        className="mt-4 space-y-2 border-t border-line pt-4"
                      >
                        <input type="hidden" name="return_to" value={returnTo} />
                        <label
                          htmlFor={`comment-${row.id}`}
                          className="text-[0.8125rem] font-semibold text-ink"
                        >
                          Feedback
                        </label>
                        <textarea
                          id={`comment-${row.id}`}
                          name="comment"
                          rows={3}
                          maxLength={2000}
                          required
                          placeholder="What went well, and what to work on next."
                          className="w-full rounded-xl border border-line bg-white px-3 py-2 text-[0.875rem] text-ink shadow-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="submit"
                            name="action"
                            value="review"
                            className="inline-flex h-9 items-center rounded-pill bg-brand px-4 text-[0.8125rem] font-semibold text-ink shadow-warm-sm transition-colors hover:bg-[#e2681a]"
                          >
                            Mark reviewed
                          </button>
                          <button
                            type="submit"
                            name="action"
                            value="return"
                            className="inline-flex h-9 items-center rounded-pill border border-line bg-white px-4 text-[0.8125rem] font-semibold text-ink shadow-warm-sm transition-colors hover:border-brand"
                          >
                            Return for rework
                          </button>
                        </div>
                      </form>
                    ) : row.teacherComment ? (
                      <div className="mt-3 border-t border-line pt-3">
                        <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-ink-muted">
                          Your feedback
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
                        Waiting for the student to submit.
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

          <Panel title="Homework submissions">
            <div className="px-5 py-4 text-[0.8125rem] leading-relaxed text-ink-muted">
              <p>
                Submitted files are served through the authenticated file route,
                so a copied link still requires a signed-in teacher, the student
                or their linked parent.
              </p>
              <Link
                href="/portal/teacher/homework-submissions"
                className="mt-3 inline-flex text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
              >
                All submissions →
              </Link>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
