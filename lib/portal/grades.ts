/**
 * SriKeys assessment framework.
 *
 * Seven categories, six descriptive grades. No percentages, no numeric marks.
 * The order here is the order printed on the report card.
 */

export const reportCategories = [
  { key: "attendance", label: "Attendance" },
  { key: "sight_reading", label: "Sight Reading" },
  { key: "aural", label: "Aural" },
  { key: "musical_expression", label: "Musical Expression" },
  { key: "theory", label: "Theory" },
  { key: "practical", label: "Practical" },
  { key: "technique", label: "Technique" },
] as const;

export type ReportCategory = (typeof reportCategories)[number]["key"];

export const gradeLabels: Record<string, string> = {
  outstanding: "Outstanding",
  excellent: "Excellent",
  very_good: "Very Good",
  good: "Good",
  satisfactory: "Satisfactory",
  fair: "Fair",
};

export const gradeOrder = [
  "outstanding",
  "excellent",
  "very_good",
  "good",
  "satisfactory",
  "fair",
] as const;

export function gradeLabel(key: string | null | undefined): string {
  return key ? (gradeLabels[key] ?? key) : "—";
}

export function categoryLabel(key: string): string {
  return reportCategories.find((entry) => entry.key === key)?.label ?? key;
}

/** Presentation-only tone for a grade badge. */
export function gradeTone(
  grade: string | null | undefined,
): "leaf" | "sun" | "peach" | "outline" {
  if (!grade) return "outline";
  if (grade === "outstanding" || grade === "excellent") return "leaf";
  if (grade === "very_good" || grade === "good") return "sun";
  return "peach";
}
