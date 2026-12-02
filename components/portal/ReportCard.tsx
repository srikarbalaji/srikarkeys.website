import { LogoMark } from "@/components/site/Logo";
import { formatDate } from "@/lib/format";
import { gradeLabel, reportCategories } from "@/lib/portal/grades";
import type { GradeRow, ReportRow } from "@/lib/portal/student-data";

/**
 * The SriKeys Academy report card.
 *
 * A formal assessment document: seven categories, six descriptive grades, no
 * percentages. Category comments sit beside each grade, with the teacher's
 * overall remark below. Printed via the browser's print dialog.
 */
export function ReportCard({
  student,
  report,
  grades,
}: {
  student: {
    fullName: string;
    reference: string;
    programme: string;
    level: string;
  };
  report: ReportRow;
  grades: GradeRow[];
}) {
  const gradeFor = (category: string) =>
    grades.find((entry) => entry.category === category);
  const hasGrades = grades.length > 0;

  return (
    <article className="print-document mx-auto w-full max-w-[52rem] overflow-hidden rounded-card border border-line bg-white shadow-warm-sm">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-line bg-cream/70 px-6 py-5 sm:px-8">
        <div className="flex items-center gap-3">
          <LogoMark className="h-12 w-12 ring-1 ring-brand/25" />
          <div>
            <p className="font-display text-[1.375rem] font-semibold leading-none tracking-tight text-ink">
              SriKeys Academy
            </p>
            <p className="mt-1 text-[0.6875rem] font-semibold uppercase tracking-[0.22em] text-brand-deep">
              Piano · Keyboard · Music Theory
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-brand-deep">
            Academic report card
          </p>
          <p className="mt-1 text-[0.8125rem] text-ink-muted">
            Issued {report.publishedAt ? formatDate(report.publishedAt) : "—"}
          </p>
        </div>
      </header>

      {/* Student block */}
      <section className="grid gap-x-8 gap-y-4 px-6 py-6 sm:grid-cols-2 sm:px-8">
        {[
          { label: "Student", value: student.fullName },
          { label: "Student ID", value: student.reference },
          { label: "Course", value: `${student.programme} · ${student.level}` },
          { label: "Teacher", value: report.teacherName },
          { label: "Reporting period", value: report.periodLabel },
          {
            label: "Period",
            value:
              report.periodStart && report.periodEnd
                ? `${formatDate(report.periodStart)} – ${formatDate(report.periodEnd)}`
                : report.quarter ?? "—",
          },
        ].map((row) => (
          <div key={row.label} className="border-b border-line/70 pb-2">
            <dt className="text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
              {row.label}
            </dt>
            <dd className="mt-1 text-[0.9375rem] font-medium text-ink">{row.value}</dd>
          </div>
        ))}
      </section>

      {/* Assessment */}
      <section className="px-6 pb-2 sm:px-8">
        <h2 className="font-display text-[1.125rem] font-semibold text-ink">
          Assessment
        </h2>
        <p className="mt-1 text-[0.75rem] text-ink-muted">
          Each category is graded on the academy scale: Outstanding, Excellent,
          Very Good, Good, Satisfactory, Fair.
        </p>

        <table className="mt-4 w-full border-collapse text-left">
          <caption className="sr-only">
            Assessment categories and grades for {student.fullName}
          </caption>
          <thead>
            <tr className="border-y border-line bg-cream/60 text-[0.625rem] uppercase tracking-[0.1em] text-ink-muted">
              <th scope="col" className="py-2.5 pl-3 pr-2 font-semibold">
                Category
              </th>
              <th scope="col" className="px-2 py-2.5 font-semibold">
                Grade
              </th>
              <th scope="col" className="py-2.5 pl-2 pr-3 font-semibold">
                Teacher comment
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {reportCategories.map((category) => {
              const entry = gradeFor(category.key);
              return (
                <tr key={category.key} className="align-top">
                  <th
                    scope="row"
                    className="py-3 pl-3 pr-2 text-[0.875rem] font-semibold text-ink"
                  >
                    {category.label}
                  </th>
                  <td className="px-2 py-3">
                    <span className="inline-flex rounded-pill bg-peach/60 px-2.5 py-1 text-[0.75rem] font-semibold text-ink">
                      {entry ? gradeLabel(entry.grade) : "—"}
                    </span>
                  </td>
                  <td className="py-3 pl-2 pr-3 text-[0.8125rem] leading-relaxed text-ink-muted">
                    {entry?.comment ?? "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {!hasGrades && (
          <p className="mt-3 rounded-xl border border-dashed border-line bg-cream/60 px-4 py-3 text-[0.8125rem] leading-relaxed text-ink-muted">
            Category grades were not recorded for this report. The teacher&apos;s
            written assessment below is the official record for this period.
          </p>
        )}
      </section>

      {/* Written assessment */}
      <section className="mt-6 grid gap-5 px-6 pb-6 sm:grid-cols-2 sm:px-8">
        <div className="rounded-xl border border-line bg-cream/40 p-4">
          <h3 className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-brand-deep">
            Teacher&apos;s overall remark
          </h3>
          <p className="mt-2 text-[0.875rem] leading-relaxed text-ink">
            {report.summary}
          </p>
        </div>
        <div className="space-y-4">
          {report.strengths && (
            <div>
              <h3 className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                Strengths
              </h3>
              <p className="mt-1 text-[0.875rem] leading-relaxed text-ink-muted">
                {report.strengths}
              </p>
            </div>
          )}
          {report.focus && (
            <div>
              <h3 className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                Next focus
              </h3>
              <p className="mt-1 text-[0.875rem] leading-relaxed text-ink-muted">
                {report.focus}
              </p>
            </div>
          )}
          {report.attendanceSummary && (
            <div>
              <h3 className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                Attendance
              </h3>
              <p className="mt-1 text-[0.875rem] leading-relaxed text-ink-muted">
                {report.attendanceSummary}
              </p>
            </div>
          )}
        </div>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-cream/60 px-6 py-4 text-[0.6875rem] text-ink-muted sm:px-8">
        <p>
          {report.teacherName} · Teacher
        </p>
        <p>SriKeys Academy · Official academic record</p>
      </footer>
    </article>
  );
}
