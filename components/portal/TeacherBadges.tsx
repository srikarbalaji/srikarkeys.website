import { Badge } from "@/components/ui/Badge";

/**
 * Shared badges for teacher workflow records so the same state always reads
 * the same way across the Teacher Portal.
 */

const attendanceLabels: Record<string, string> = {
  present: "Present",
  late: "Late",
  absent: "Absent",
  excused: "Excused",
};

const attendanceTones = {
  present: "leaf",
  late: "sun",
  absent: "orange",
  excused: "peach",
} as const;

export function AttendanceBadge({ status }: { status: string | null }) {
  if (!status) return <Badge tone="outline">Not marked</Badge>;
  return (
    <Badge tone={attendanceTones[status as keyof typeof attendanceTones] ?? "outline"}>
      {attendanceLabels[status] ?? status}
    </Badge>
  );
}

const submissionLabels: Record<string, string> = {
  assigned: "Awaiting work",
  submitted: "Submitted",
  completed: "Reviewed",
};

const submissionTones = {
  assigned: "peach",
  submitted: "sun",
  completed: "leaf",
} as const;

export function SubmissionBadge({ status }: { status: string }) {
  return (
    <Badge tone={submissionTones[status as keyof typeof submissionTones] ?? "outline"}>
      {submissionLabels[status] ?? status}
    </Badge>
  );
}

const reportLabels: Record<string, string> = {
  draft: "Draft",
  submitted: "Submitted for review",
  returned: "Returned for revision",
  published: "Published",
};

const reportTones = {
  draft: "outline",
  submitted: "sun",
  returned: "orange",
  published: "leaf",
} as const;

export function ReportStatusBadge({ status }: { status: string }) {
  return (
    <Badge tone={reportTones[status as keyof typeof reportTones] ?? "outline"}>
      {reportLabels[status] ?? status}
    </Badge>
  );
}

export function VisibilityBadge({ visibility }: { visibility: string }) {
  return visibility === "private" ? (
    <Badge tone="ink">Internal only</Badge>
  ) : (
    <Badge tone="leaf">Shared with family</Badge>
  );
}

export function HomeworkCategoryBadge({ category }: { category: string | null }) {
  if (!category) return null;
  const labels: Record<string, string> = {
    piano_practice: "Piano practice",
    keyboard_practice: "Keyboard practice",
    music_theory: "Music theory",
    theory_worksheet: "Theory worksheet",
    sheet_music: "Sheet music",
    listening: "Listening",
    other: "General",
  };
  return <Badge tone="peach">{labels[category] ?? category}</Badge>;
}
