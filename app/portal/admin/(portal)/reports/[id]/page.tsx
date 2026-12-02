import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdminPortal } from "@/lib/auth";
import {
  adminReport,
  adminReportRevisions,
  parseRevisionSnapshot,
} from "@/lib/admin/reports";
import { adminErrorMessage } from "@/lib/admin/messages";
import { Alert, PageHeader, Panel } from "@/components/portal/Primitives";
import { ReportStatusBadge } from "@/components/portal/TeacherBadges";
import { reportGradeRows } from "@/lib/portal/teacher-data";
import {
  reportReviewEvents,
  reviewActionLabels,
} from "@/lib/portal/report-review";
import {
  publicationActionLabels,
  reportPublicationEvents,
} from "@/lib/portal/report-publication";
import {
  categoryLabel,
  gradeLabel,
  gradeTone,
  reportCategories,
} from "@/lib/portal/grades";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Field, Textarea } from "@/components/ui/Field";
import { buttonClass } from "@/components/ui/Button";
import { formatDate, formatDateTime } from "@/lib/format";

export const metadata: Metadata = {
  title: "Report review · Admin Portal",
  robots: { index: false, follow: false },
};

export default async function AdminReportPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    returned?: string;
    published?: string;
    recalled?: string;
    error?: string;
  }>;
}) {
  await requireAdminPortal();
  const { id } = await params;
  const query = await searchParams;

  const report = adminReport(id);
  if (!report) notFound();

  const grades = reportGradeRows(report.id);
  const revisions = adminReportRevisions(report.id);
  const events = reportReviewEvents(report.id);
  const publications = reportPublicationEvents(report.id);
  const gradeFor = (category: string) =>
    grades.find((entry) => entry.category === category);

  return (
    <>
      <Link
        href="/portal/admin/reports"
        className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
      >
        ← Progress reports
      </Link>

      <div className="mt-4">
        <PageHeader
          eyebrow="Report review"
          title={`${report.studentName} · ${report.periodLabel}`}
          description={`${report.kind === "monthly" ? "Monthly" : "Quarterly"} report${
            report.teacherName ? ` · ${report.teacherName}` : ""
          }${
            report.periodStart && report.periodEnd
              ? ` · ${formatDate(report.periodStart)} – ${formatDate(report.periodEnd)}`
              : ""
          }`}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {report.revisionNo > 0 && (
                <Badge tone="outline">Revision {report.revisionNo}</Badge>
              )}
              <ReportStatusBadge status={report.status} />
            </div>
          }
        />
      </div>

      {query.returned === "1" && (
        <div className="mt-5">
          <Alert tone="success" title="Returned to the teacher">
            The note is saved and the report is reopened for{" "}
            {report.teacherName ?? "the teacher"} to revise. Nothing has been
            published.
          </Alert>
        </div>
      )}
      {query.published === "1" && (
        <div className="mt-5">
          <Alert tone="success" title="Report card published">
            {report.studentName} and every linked parent now see this report card
            in the Student &amp; Parent Portal, and each received an in-app
            notification. Published by {report.publishedByName ?? "the academy"}.
          </Alert>
        </div>
      )}
      {query.recalled === "1" && (
        <div className="mt-5">
          <Alert tone="warning" title="Report card recalled">
            The card is offline for the student and parents and is back with{" "}
            {report.teacherName ?? "the teacher"} to revise. Resubmitting adds a
            new revision; the version that was published stays in the history.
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

      {report.status === "returned" && (
        <div className="mt-5">
          <Alert tone="warning" title="With the teacher for revision">
            <p className="whitespace-pre-line">
              {report.reviewNote ??
                "This report was returned without a note on record."}
            </p>
            <p className="mt-2 text-[0.8125rem]">
              Returned
              {report.reviewedByName ? ` by ${report.reviewedByName}` : ""}
              {report.reviewedAt ? ` · ${formatDateTime(report.reviewedAt)}` : ""}.
              It comes back here as a new revision when the teacher resubmits.
            </p>
          </Alert>
        </div>
      )}

      {report.status === "submitted" && report.revisionNo > 1 && (
        <div className="mt-5">
          <Alert tone="info" title={`Revision ${report.revisionNo} received`}>
            The teacher has revised this report after an earlier return. Review
            the current content and the revision history below.
          </Alert>
        </div>
      )}

      {report.status === "draft" && (
        <div className="mt-5">
          <Alert tone="info" title="Draft, not yet submitted">
            The teacher is still working on this report. Nothing can be returned
            until it is submitted for review.
          </Alert>
        </div>
      )}

      {report.status === "published" && (
        <div className="mt-5">
          <Alert tone="success" title="Published report card">
            Published{" "}
            {report.publishedAt ? formatDate(report.publishedAt) : "previously"}
            {report.publishedByName ? ` by ${report.publishedByName}` : ""} ·
            revision {report.revisionNo > 0 ? report.revisionNo : 1}. Published
            reports are read-only for teachers.
          </Alert>
        </div>
      )}

      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <Panel title="Narrative">
            <div className="space-y-4 px-5 py-5 text-[0.9375rem] leading-relaxed text-ink">
              <p className="whitespace-pre-line">{report.summary}</p>
              <dl className="grid gap-4 sm:grid-cols-2">
                {[
                  { label: "Strengths", value: report.strengths },
                  { label: "Focus", value: report.focus },
                  { label: "Goals", value: report.nextQuarterGoals },
                  { label: "Attendance summary", value: report.attendanceSummary },
                ].map((row) => (
                  <div key={row.label}>
                    <dt className="text-[0.75rem] font-semibold uppercase tracking-wide text-ink-muted">
                      {row.label}
                    </dt>
                    <dd className="mt-1 whitespace-pre-line text-[0.875rem] text-ink">
                      {row.value || "—"}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </Panel>

          <Panel
            title="Assessment"
            description="Seven categories, six academy grades, no marks or percentages."
          >
            <ul className="divide-y divide-line">
              {reportCategories.map((category) => {
                const row = gradeFor(category.key);
                return (
                  <li
                    key={category.key}
                    className="flex flex-wrap items-start justify-between gap-3 px-5 py-3.5"
                  >
                    <div className="min-w-0">
                      <p className="text-[0.875rem] font-semibold text-ink">
                        {categoryLabel(category.key)}
                      </p>
                      {row?.comment && (
                        <p className="mt-0.5 text-[0.8125rem] leading-relaxed text-ink-muted">
                          {row.comment}
                        </p>
                      )}
                    </div>
                    <Badge tone={gradeTone(row?.grade)}>
                      {gradeLabel(row?.grade)}
                    </Badge>
                  </li>
                );
              })}
            </ul>
          </Panel>
        </div>

        <div className="space-y-5">
          {report.status === "submitted" && (
            <Panel
              title="Publish report card"
              description="An explicit, recorded decision. Only the academy can publish."
            >
              <form
                action={`/api/portal/admin/reports/${report.id}`}
                method="post"
                className="space-y-4 px-5 py-5"
              >
                <input type="hidden" name="action" value="publish" />
                <input
                  type="hidden"
                  name="return_to"
                  value={`/portal/admin/reports/${report.id}`}
                />
                <p className="text-[0.875rem] leading-relaxed text-ink">
                  Publishing {report.studentName}&apos;s {report.periodLabel}
                  {" "}report (revision{" "}
                  {report.revisionNo > 0 ? report.revisionNo : 1}) makes it
                  visible to the student and every linked parent. Each of them
                  receives an in-app notification; nobody else can see it.
                </p>
                {report.gradeCount < 7 && (
                  <Alert
                    tone="warning"
                    title={`Only ${report.gradeCount} of 7 categories are graded`}
                  >
                    The card prints the missing categories as ungraded. Return it
                    to the teacher if a grade or comment is missing.
                  </Alert>
                )}
                <label
                  htmlFor="confirm-publish"
                  className="flex cursor-pointer items-start gap-3 text-[0.875rem] leading-relaxed"
                >
                  <input
                    id="confirm-publish"
                    name="confirm"
                    type="checkbox"
                    value="publish"
                    required
                    className="mt-1 h-[1.15rem] w-[1.15rem] flex-none rounded-[6px] border border-line accent-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep focus-visible:ring-offset-2"
                  />
                  <span className="text-ink-muted">
                    I have reviewed this report card and confirm it is ready to
                    publish.
                  </span>
                </label>
                <button type="submit" className={buttonClass("primary", "md")}>
                  Publish report card
                </button>
                <p className="text-[0.75rem] leading-relaxed text-ink-muted">
                  Your name and the time are recorded. The submitted version
                  stays in the revision history, and a correction can be made
                  later by recalling the card.
                </p>
              </form>
            </Panel>
          )}

          {report.status === "published" && (
            <Panel
              title="Published report card"
              description="Live in the Student & Parent Portal."
            >
              <div className="space-y-4 px-5 py-5">
                <dl className="divide-y divide-line text-[0.875rem]">
                  {[
                    {
                      label: "Published by",
                      value: report.publishedByName ?? "Academy",
                    },
                    {
                      label: "Published at",
                      value: report.publishedAt
                        ? formatDateTime(report.publishedAt)
                        : "—",
                    },
                    {
                      label: "Version",
                      value: `Revision ${report.revisionNo > 0 ? report.revisionNo : 1}`,
                    },
                    {
                      label: "Visible to",
                      value: `${report.studentName} and linked parents`,
                    },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="flex items-baseline justify-between gap-4 py-2.5"
                    >
                      <dt className="text-[0.8125rem] text-ink-muted">
                        {row.label}
                      </dt>
                      <dd className="max-w-[60%] break-words text-right font-medium text-ink">
                        {row.value}
                      </dd>
                    </div>
                  ))}
                </dl>

                <Alert tone="info" title="Corrections are recorded">
                  Recalling takes the card offline for the family. The teacher
                  revises it, resubmits, and you publish the new revision. The
                  version published now stays in the revision history and the
                  publication trail.
                </Alert>

                <form
                  action={`/api/portal/admin/reports/${report.id}`}
                  method="post"
                  className="space-y-3"
                >
                  <input type="hidden" name="action" value="recall" />
                  <input
                    type="hidden"
                    name="return_to"
                    value={`/portal/admin/reports/${report.id}`}
                  />
                  <Field
                    label="What needs correcting?"
                    htmlFor="recall-note"
                    required
                    hint="The teacher sees this note and the reason stays in the review history."
                  >
                    <Textarea
                      id="recall-note"
                      name="note"
                      rows={4}
                      minLength={5}
                      maxLength={2000}
                      required
                      placeholder="e.g. The Technique grade was recorded against the wrong category."
                    />
                  </Field>
                  <button
                    type="submit"
                    className={buttonClass("secondary", "md")}
                  >
                    Recall for correction
                  </button>
                </form>
              </div>
            </Panel>
          )}

          {report.status === "submitted" && (
            <Panel
              title="Return for revision"
              description="A note is required, because the teacher acts on it."
            >
              <form
                action={`/api/portal/admin/reports/${report.id}`}
                method="post"
                className="space-y-4 px-5 py-5"
              >
                <input type="hidden" name="action" value="return" />
                <input
                  type="hidden"
                  name="return_to"
                  value={`/portal/admin/reports/${report.id}`}
                />
                <Field
                  label="Review note for the teacher"
                  htmlFor="review-note"
                  required
                  hint="The teacher sees this note in the Teacher Portal and in the review history."
                >
                  <Textarea
                    id="review-note"
                    name="note"
                    rows={5}
                    minLength={5}
                    maxLength={2000}
                    required
                    placeholder="What needs to change before this report can be published?"
                  />
                </Field>
                <button type="submit" className={buttonClass("secondary", "md")}>
                  Return to teacher for revision
                </button>
                <p className="text-[0.75rem] leading-relaxed text-ink-muted">
                  Returning reopens the report for the teacher and keeps the
                  current version in the revision history. It does not publish
                  the report card.
                </p>
              </form>
            </Panel>
          )}

          {report.status !== "submitted" && report.status !== "published" && (
            <Panel
              title="Return for revision"
              description="A submitted report can be sent back with a note."
            >
              <div className="space-y-3 px-5 py-5 text-[0.875rem] leading-relaxed text-ink">
                {report.status === "returned" ? (
                  <>
                    <p className="font-semibold">Waiting for the teacher.</p>
                    <p className="text-ink-muted">
                      The report reopens here when it is resubmitted, with a new
                      revision. The note below stays in the review history even
                      after it is resubmitted.
                    </p>
                    <blockquote className="rounded-xl border border-line bg-cream px-4 py-3 text-[0.875rem] whitespace-pre-line">
                      {report.reviewNote ?? "No note on record."}
                    </blockquote>
                  </>
                ) : (
                  <p className="text-ink-muted">
                    Nothing to review yet: the teacher has not submitted this
                    report.
                  </p>
                )}
              </div>
            </Panel>
          )}

          <Card className="p-5">
            <h2 className="type-h4">Report</h2>
            <dl className="mt-4 divide-y divide-line text-[0.875rem]">
              {[
                { label: "Student", value: report.studentName },
                { label: "Teacher", value: report.teacherName ?? "—" },
                { label: "Period", value: report.periodLabel },
                { label: "Quarter", value: report.quarter ?? "—" },
                { label: "Grades set", value: `${report.gradeCount} of 7` },
                ...(report.status === "published"
                  ? [
                      {
                        label: "Published by",
                        value: report.publishedByName ?? "Academy",
                      },
                    ]
                  : []),
                {
                  label: "Last updated",
                  value: report.updatedAt ? formatDateTime(report.updatedAt) : "—",
                },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-baseline justify-between gap-4 py-2.5"
                >
                  <dt className="text-[0.8125rem] text-ink-muted">{row.label}</dt>
                  <dd className="max-w-[60%] break-words text-right font-medium text-ink">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </Card>

          <Panel
            title="Revision history"
            description="A snapshot is kept each time the teacher submits."
          >
            {revisions.length === 0 ? (
              <p className="px-5 py-6 text-[0.875rem] text-ink-muted">
                No revisions yet. Submitting creates the first snapshot.
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {revisions.map((revision) => {
                  const snapshot = parseRevisionSnapshot(revision.snapshot);
                  return (
                    <li key={revision.id} className="px-5 py-3.5">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-[0.875rem] font-semibold text-ink">
                          Revision {revision.revisionNo}
                        </p>
                        <span className="text-[0.75rem] text-ink-muted">
                          {formatDateTime(revision.createdAt)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[0.75rem] text-ink-muted">
                        {revision.note ?? "Submitted"}
                        {revision.createdByName
                          ? ` · ${revision.createdByName}`
                          : ""}
                      </p>
                      {snapshot && (
                        <p className="mt-1 text-[0.75rem] text-ink-muted">
                          Recorded state:{" "}
                          <span className="font-medium text-ink">
                            {snapshot.status === "submitted"
                              ? "Submitted for review"
                              : snapshot.status === "published"
                                ? "Published"
                                : snapshot.status === "returned"
                                  ? "Returned for revision"
                                  : snapshot.status === "draft"
                                    ? "Draft"
                                    : "Unknown"}
                          </span>
                          {(snapshot.status === "draft" ||
                            snapshot.status === "returned") &&
                            " · legacy snapshot, written before the submission state was saved"}
                        </p>
                      )}
                      {snapshot && (snapshot.summary || snapshot.grades.length > 0) && (
                        <details className="mt-2">
                          <summary className="cursor-pointer text-[0.75rem] font-semibold text-brand-deep">
                            View this snapshot
                          </summary>
                          <div className="mt-2 rounded-xl border border-line bg-cream/60 px-3 py-3">
                            {snapshot.summary && (
                              <p className="whitespace-pre-line text-[0.8125rem] leading-relaxed text-ink">
                                {snapshot.summary}
                              </p>
                            )}
                            {snapshot.grades.length > 0 && (
                              <ul className="mt-2 space-y-1 text-[0.75rem] text-ink-muted">
                                {snapshot.grades.map((grade) => (
                                  <li key={grade.category}>
                                    {categoryLabel(grade.category)}:{" "}
                                    <span className="font-medium text-ink">
                                      {gradeLabel(grade.grade)}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            )}
                            {(snapshot.priorReviewNote ?? snapshot.reviewNote) && (
                              <p className="mt-2 text-[0.75rem] text-ink-muted">
                                Returned with:{" "}
                                {snapshot.priorReviewNote ?? snapshot.reviewNote}
                              </p>
                            )}
                            {snapshot.publishedAt && (
                              <p className="mt-2 text-[0.75rem] text-ink-muted">
                                Previously published {formatDate(snapshot.publishedAt)}
                              </p>
                            )}
                          </div>
                        </details>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          <Panel
            title="Review history"
            description="Every return and resubmission, newest last."
          >
            {events.length === 0 ? (
              <p className="px-5 py-6 text-[0.875rem] text-ink-muted">
                No academy review yet.
              </p>
            ) : (
              <ol className="divide-y divide-line">
                {events.map((event) => (
                  <li key={event.id} className="px-5 py-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge tone={event.action === "returned" ? "orange" : "sun"}>
                        {reviewActionLabels[event.action] ?? event.action}
                      </Badge>
                      <span className="text-[0.75rem] text-ink-muted">
                        {formatDateTime(event.createdAt)}
                      </span>
                    </div>
                    {event.note && (
                      <p className="mt-2 whitespace-pre-line text-[0.8125rem] leading-relaxed text-ink">
                        {event.note}
                      </p>
                    )}
                    <p className="mt-1 text-[0.75rem] text-ink-muted">
                      {event.actorName ?? "Academy"}
                      {event.revisionNo ? ` · revision ${event.revisionNo}` : ""}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </Panel>

          <Panel
            title="Publication history"
            description="Every publication and recall, newest last."
          >
            {publications.length === 0 ? (
              <p className="px-5 py-6 text-[0.875rem] text-ink-muted">
                Not published yet.
              </p>
            ) : (
              <ol className="divide-y divide-line">
                {publications.map((event) => (
                  <li key={event.id} className="px-5 py-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge
                        tone={event.action === "published" ? "leaf" : "orange"}
                      >
                        {publicationActionLabels[event.action] ?? event.action}
                      </Badge>
                      <span className="text-[0.75rem] text-ink-muted">
                        {formatDateTime(event.createdAt)}
                      </span>
                    </div>
                    {event.note && (
                      <p className="mt-2 whitespace-pre-line text-[0.8125rem] leading-relaxed text-ink">
                        {event.note}
                      </p>
                    )}
                    <p className="mt-1 text-[0.75rem] text-ink-muted">
                      {event.actorName ?? "Academy"}
                      {event.revisionNo ? ` · revision ${event.revisionNo}` : ""}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
