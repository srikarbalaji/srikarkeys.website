import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireTeacherPortal } from "@/lib/auth";
import { Alert, PageHeader, Panel } from "@/components/portal/Primitives";
import { ReportStatusBadge } from "@/components/portal/TeacherBadges";
import { TeacherReportForm } from "@/components/portal/TeacherReportForm";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { formatDate, formatDateTime } from "@/lib/format";
import {
  categoryLabel,
  gradeLabel,
  gradeTone,
  reportCategories,
} from "@/lib/portal/grades";
import {
  reportGradeRows,
  reportRevisions,
  teacherReport,
} from "@/lib/portal/teacher-data";
import { teacherErrorMessage } from "@/lib/portal/teacher-messages";
import {
  reportReviewEvents,
  reviewActionLabels,
} from "@/lib/portal/report-review";

export const metadata: Metadata = {
  title: "Progress report · Teacher Portal",
  robots: { index: false, follow: false },
};

export default async function TeacherReportPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string; saved?: string; error?: string }>;
}) {
  const { teacher, students } = await requireTeacherPortal();
  const { id } = await params;
  const query = await searchParams;

  const report = teacherReport(teacher.id, id);
  if (!report) notFound();

  const grades = reportGradeRows(report.id);
  const revisions = reportRevisions(report.id);
  const reviewEvents = reportReviewEvents(report.id);
  const editable = report.status === "draft" || report.status === "returned";
  const gradeFor = (category: string) =>
    grades.find((entry) => entry.category === category);

  return (
    <>
      <Link
        href="/portal/teacher/reports"
        className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
      >
        ← Progress reports
      </Link>

      <div className="mt-4">
        <PageHeader
          eyebrow={`${report.kind === "monthly" ? "Monthly" : "Quarterly"} report`}
          title={`${report.studentName} · ${report.periodLabel}`}
          description={
            report.periodStart && report.periodEnd
              ? `${formatDate(report.periodStart)} – ${formatDate(report.periodEnd)}`
              : "Assessment draft for the academy's review."
          }
          actions={<ReportStatusBadge status={report.status} />}
        />
      </div>

      {query.created === "1" && (
        <div className="mt-5">
          <Alert tone="success" title="Draft created">
            It is private to you and the academy until you submit it for review.
          </Alert>
        </div>
      )}
      {query.saved === "draft" && (
        <div className="mt-5">
          <Alert tone="success" title="Draft saved">
            Nothing has been sent for review yet.
          </Alert>
        </div>
      )}
      {query.saved === "submitted" && (
        <div className="mt-5">
          <Alert tone="success" title="Submitted for academy review">
            The report is locked while the academy reviews it. A revision
            snapshot was saved.
          </Alert>
        </div>
      )}
      {query.error && (
        <div className="mt-5">
          <Alert tone="error" title="Report not saved">
            {teacherErrorMessage(query.error)}
          </Alert>
        </div>
      )}

      {report.status === "returned" && (
        <div className="mt-5">
          <Alert tone="warning" title="Returned for revision">
            <p className="whitespace-pre-line">
              {report.reviewNote ??
                "The academy returned this report for revision. Update it and submit again."}
            </p>
            <p className="mt-2 text-[0.8125rem]">
              {report.reviewerName
                ? `Reviewer: ${report.reviewerName}`
                : "Reviewer: the academy"}
              {report.reviewedAt ? ` · ${formatDateTime(report.reviewedAt)}` : ""}.
              Edit the report below and submit it again; a new revision is added
              and this note stays in the review history.
            </p>
          </Alert>
        </div>
      )}

      {report.status === "submitted" && (
        <div className="mt-5">
          <Alert tone="info" title="With the academy">
            This report is locked for review. It reopens here if the academy
            returns it to you.
          </Alert>
        </div>
      )}

      {report.status === "published" && (
        <div className="mt-5">
          <Alert tone="success" title="Published by the academy">
            Published {report.publishedAt ? formatDate(report.publishedAt) : "recently"}.
            Published reports are read-only for teachers.
          </Alert>
        </div>
      )}

      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          {editable ? (
            <TeacherReportForm
              action={`/api/portal/teacher/reports/${report.id}`}
              returnTo={`/portal/teacher/reports/${report.id}`}
              students={students}
              lockStudent
              report={{
                studentId: report.studentId,
                kind: report.kind,
                periodLabel: report.periodLabel,
                quarter: report.quarter,
                periodStart: report.periodStart,
                periodEnd: report.periodEnd,
                summary: report.summary,
                strengths: report.strengths,
                focus: report.focus,
                nextQuarterGoals: report.nextQuarterGoals,
                attendanceSummary: report.attendanceSummary,
              }}
              grades={grades}
            />
          ) : (
            <>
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
            </>
          )}
        </div>

        <div className="space-y-5">
          <Card className="p-5">
            <h2 className="type-h4">Report</h2>
            <dl className="mt-4 divide-y divide-line text-[0.875rem]">
              {[
                { label: "Student", value: report.studentName },
                { label: "Period", value: report.periodLabel },
                { label: "Type", value: report.kind === "monthly" ? "Monthly" : "Quarterly" },
                { label: "Quarter", value: report.quarter ?? "—" },
                { label: "Grades set", value: `${report.gradeCount} of 7` },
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
                  <dd className="text-right font-medium text-ink">{row.value}</dd>
                </div>
              ))}
            </dl>
          </Card>

          <Panel
            title="Revision history"
            description="A snapshot is kept each time the report is submitted."
          >
            {revisions.length === 0 ? (
              <p className="px-5 py-6 text-[0.875rem] text-ink-muted">
                No revisions yet. Submitting the report creates the first
                snapshot.
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {revisions.map((revision) => (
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
                      {revision.createdByName ? ` · ${revision.createdByName}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel
            title="Review history"
            description="Academy notes and returns, kept for reference."
          >
            {reviewEvents.length === 0 ? (
              <p className="px-5 py-6 text-[0.875rem] text-ink-muted">
                The academy has not reviewed this report yet.
              </p>
            ) : (
              <ol className="divide-y divide-line">
                {reviewEvents.map((event) => (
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

          <Panel title="Publication">
            <p className="px-5 py-4 text-[0.8125rem] leading-relaxed text-ink-muted">
              Only the academy can publish a report card. Teachers can save
              drafts and submit them for review, never publish. If a published
              card needs correcting, the academy recalls it and it reopens here
              with a note.
            </p>
          </Panel>
        </div>
      </div>
    </>
  );
}
