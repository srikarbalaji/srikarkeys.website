import { reportCategories } from "@/lib/portal/grades";
import type { ReportFields } from "@/lib/portal/teacher-writes";

/** Reads the report editor form into the shape the server validates. */
export function reportFieldsFrom(form: FormData): ReportFields {
  const value = (key: string) => String(form.get(key) ?? "");
  return {
    studentId: value("student_id"),
    kind: value("kind"),
    periodLabel: value("period_label"),
    quarter: value("quarter"),
    periodStart: value("period_start"),
    periodEnd: value("period_end"),
    summary: value("summary"),
    strengths: value("strengths"),
    focus: value("focus"),
    nextQuarterGoals: value("next_quarter_goals"),
    attendanceSummary: value("attendance_summary"),
    grades: reportCategories.map((category) => ({
      category: category.key,
      grade: value(`grade_${category.key}`),
      comment: value(`comment_${category.key}`),
    })),
  };
}
