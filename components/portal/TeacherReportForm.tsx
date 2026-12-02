import { Panel } from "@/components/portal/Primitives";
import { buttonClass } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import type { PortalStudent } from "@/lib/auth";
import {
  gradeLabels,
  gradeOrder,
  reportCategories,
} from "@/lib/portal/grades";

/**
 * Shared report editor used for a new draft and for editing a returned draft.
 *
 * It only ever posts to the Teacher Portal report endpoints, which write
 * 'draft' or 'submitted'. There is no publication control here by design.
 */

export type ReportFormValues = {
  studentId: string;
  kind: string;
  periodLabel: string;
  quarter: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  summary: string;
  strengths: string | null;
  focus: string | null;
  nextQuarterGoals: string | null;
  attendanceSummary: string | null;
};

export type ReportFormGrade = {
  category: string;
  grade: string;
  comment: string | null;
};

export function TeacherReportForm({
  action,
  returnTo,
  students,
  report,
  grades = [],
  defaultStudentId = "",
  lockStudent = false,
}: {
  action: string;
  returnTo: string;
  students: PortalStudent[];
  report?: ReportFormValues;
  grades?: ReportFormGrade[];
  defaultStudentId?: string;
  lockStudent?: boolean;
}) {
  const gradeFor = (category: string) =>
    grades.find((entry) => entry.category === category);

  return (
    <form action={action} method="post" className="space-y-5">
      <input type="hidden" name="return_to" value={returnTo} />

      <Panel
        title="Student & period"
        description="One report per student and period. Use the academy's period naming."
      >
        <div className="grid gap-4 px-5 py-5 sm:grid-cols-2">
          {lockStudent && report ? (
            <>
              <input type="hidden" name="student_id" value={report.studentId} />
              <div>
                <p className="text-[0.8125rem] font-semibold text-ink">Student</p>
                <p className="mt-2 text-[0.9375rem] text-ink">
                  {students.find((entry) => entry.id === report.studentId)?.fullName ??
                    "Assigned student"}
                </p>
              </div>
            </>
          ) : (
            <Field label="Student" htmlFor="report-student" required>
              <Select
                id="report-student"
                name="student_id"
                defaultValue={report?.studentId ?? defaultStudentId}
                required
              >
                <option value="" disabled>
                  Choose a student
                </option>
                {students.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.fullName} · {entry.level}
                  </option>
                ))}
              </Select>
            </Field>
          )}

          <Field label="Report type" htmlFor="report-kind" required>
            <Select
              id="report-kind"
              name="kind"
              defaultValue={report?.kind ?? "quarterly"}
              required
            >
              <option value="quarterly">Quarterly report</option>
              <option value="monthly">Monthly report</option>
            </Select>
          </Field>

          <Field
            label="Period label"
            htmlFor="report-period"
            hint="For example: Quarter 4 · 2026"
            required
          >
            <Input
              id="report-period"
              name="period_label"
              maxLength={80}
              defaultValue={report?.periodLabel ?? ""}
              placeholder="Quarter 4 · 2026"
              required
            />
          </Field>

          <Field label="Quarter reference" htmlFor="report-quarter">
            <Input
              id="report-quarter"
              name="quarter"
              maxLength={40}
              defaultValue={report?.quarter ?? ""}
              placeholder="Q4 2026"
            />
          </Field>

          <Field label="Period start" htmlFor="report-start">
            <Input
              id="report-start"
              name="period_start"
              type="date"
              defaultValue={report?.periodStart ?? ""}
            />
          </Field>

          <Field label="Period end" htmlFor="report-end">
            <Input
              id="report-end"
              name="period_end"
              type="date"
              defaultValue={report?.periodEnd ?? ""}
            />
          </Field>
        </div>
      </Panel>

      <Panel
        title="Narrative"
        description="Written feedback for the family. No marks, percentages or invented scores."
      >
        <div className="space-y-4 px-5 py-5">
          <Field label="Summary" htmlFor="report-summary">
            <Textarea
              id="report-summary"
              name="summary"
              rows={5}
              maxLength={6000}
              defaultValue={report?.summary ?? ""}
              placeholder="How the term went, what is secure and what is developing."
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Strengths" htmlFor="report-strengths">
              <Textarea
                id="report-strengths"
                name="strengths"
                rows={3}
                maxLength={4000}
                defaultValue={report?.strengths ?? ""}
              />
            </Field>
            <Field label="Focus for next term" htmlFor="report-focus">
              <Textarea
                id="report-focus"
                name="focus"
                rows={3}
                maxLength={4000}
                defaultValue={report?.focus ?? ""}
              />
            </Field>
            <Field label="Goals" htmlFor="report-goals">
              <Textarea
                id="report-goals"
                name="next_quarter_goals"
                rows={3}
                maxLength={4000}
                defaultValue={report?.nextQuarterGoals ?? ""}
              />
            </Field>
            <Field
              label="Attendance summary"
              htmlFor="report-attendance"
              hint="Optional. Never include fee or payment information."
            >
              <Textarea
                id="report-attendance"
                name="attendance_summary"
                rows={3}
                maxLength={4000}
                defaultValue={report?.attendanceSummary ?? ""}
              />
            </Field>
          </div>
        </div>
      </Panel>

      <Panel
        title="Assessment"
        description="The seven SriKeys categories and the six academy grades."
      >
        <div className="divide-y divide-line">
          {reportCategories.map((category) => {
            const row = gradeFor(category.key);
            return (
              <div key={category.key} className="px-5 py-4">
                <div className="grid gap-3 sm:grid-cols-[minmax(0,9rem)_minmax(0,11rem)_minmax(0,1fr)] sm:items-start">
                  <label
                    htmlFor={`grade_${category.key}`}
                    className="text-[0.875rem] font-semibold text-ink sm:pt-2.5"
                  >
                    {category.label}
                  </label>
                  <div>
                    <span className="sr-only">{category.label} grade</span>
                    <Select
                      id={`grade_${category.key}`}
                      name={`grade_${category.key}`}
                      defaultValue={row?.grade ?? ""}
                    >
                      <option value="">Not assessed</option>
                      {gradeOrder.map((grade) => (
                        <option key={grade} value={grade}>
                          {gradeLabels[grade]}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <label
                      htmlFor={`comment_${category.key}`}
                      className="sr-only"
                    >
                      {category.label} comment
                    </label>
                    <textarea
                      id={`comment_${category.key}`}
                      name={`comment_${category.key}`}
                      rows={2}
                      maxLength={1000}
                      defaultValue={row?.comment ?? ""}
                      placeholder={`Comment on ${category.label.toLowerCase()}`}
                      className="w-full rounded-input border border-line bg-white px-4 py-2.5 text-[0.875rem] text-ink placeholder:text-ink-muted/70 shadow-warm-sm outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Panel>

      <div className="rounded-card border border-line bg-cream/60 p-5">
        <p className="text-[0.8125rem] leading-relaxed text-ink-muted">
          <span className="font-semibold text-ink">Submitting locks the draft</span>{" "}
          and sends it to the academy for review. Only the academy can publish a
          report card. If it is returned to you, it reopens here with the
          reviewer&apos;s note.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="submit"
            name="action"
            value="save"
            className={buttonClass("secondary", "md")}
          >
            Save draft
          </button>
          <button
            type="submit"
            name="action"
            value="submit"
            className={buttonClass("primary", "md")}
          >
            Submit for academy review
          </button>
        </div>
      </div>
    </form>
  );
}
