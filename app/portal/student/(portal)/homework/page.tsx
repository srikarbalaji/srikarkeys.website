import type { Metadata } from "next";
import Link from "next/link";
import { requireStudentPortal } from "@/lib/auth";
import {
  DataTable,
  EmptyState,
  PageHeader,
  Panel,
  type Column,
} from "@/components/portal/Primitives";
import { Badge } from "@/components/ui/Badge";
import { formatShortDate } from "@/lib/format";
import { homeworkList, type HomeworkRow } from "@/lib/portal/student-data";

export const metadata: Metadata = {
  title: "Homework · Student & Parent Portal",
  robots: { index: false, follow: false },
};

const statusTone = {
  pending: "peach",
  overdue: "orange",
  submitted: "sun",
  reviewed: "leaf",
} as const;

const categoryLabels: Record<string, string> = {
  piano_practice: "Piano practice",
  keyboard_practice: "Keyboard practice",
  music_theory: "Music theory",
  theory_worksheet: "Theory worksheet",
  sheet_music: "Sheet music",
  listening: "Listening",
  other: "General",
};

const filters = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "submitted", label: "Submitted" },
  { key: "reviewed", label: "Reviewed" },
  { key: "overdue", label: "Overdue" },
];

export default async function HomeworkPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const { user, student } = await requireStudentPortal();
  const { filter } = await searchParams;
  const active = filters.some((entry) => entry.key === filter)
    ? (filter as string)
    : "all";
  const rows = homeworkList(student.id, { filter: active });

  const columns: Column<HomeworkRow>[] = [
    {
      key: "title",
      header: "Assignment",
      cell: (row) => (
        <span>
          <Link
            href={`/portal/student/homework/${row.id}`}
            className="font-semibold text-ink underline decoration-line underline-offset-4 hover:decoration-brand"
          >
            {row.title}
          </Link>
          <span className="block text-[0.75rem] text-ink-muted">
            {row.courseTitle} · {row.teacherName}
          </span>
        </span>
      ),
    },
    {
      key: "category",
      header: "Type",
      secondary: true,
      cell: (row) => (row.category ? (categoryLabels[row.category] ?? row.category) : "—"),
    },
    {
      key: "due",
      header: "Due",
      cell: (row) => (
        <span className="text-ink">{formatShortDate(row.dueAt)}</span>
      ),
    },
    {
      key: "status",
      header: "Status",
      align: "right",
      cell: (row) => (
        <Badge tone={statusTone[row.displayStatus]}>{row.displayStatus}</Badge>
      ),
    },
    {
      key: "open",
      header: "",
      align: "right",
      cell: (row) => (
        <Link
          href={`/portal/student/homework/${row.id}`}
          className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
        >
          Open
        </Link>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Student & Parent Portal"
        title="Homework"
        description={
          user.role === "parent"
            ? `Assignments and submission status for ${student.fullName}. Parents can monitor but not submit.`
            : "Every assignment your teacher has set, with its due date, submission and feedback."
        }
      />

      <div className="mt-6">
        <Panel
          title="Assignments"
          description={`${rows.length} shown`}
          action={
            <div className="flex flex-wrap gap-1.5">
              {filters.map((entry) => (
                <Link
                  key={entry.key}
                  href={`/portal/student/homework${entry.key === "all" ? "" : `?filter=${entry.key}`}`}
                  className={`rounded-pill px-3 py-1.5 text-[0.75rem] font-semibold transition-colors ${
                    active === entry.key
                      ? "bg-brand/15 text-brand-deep"
                      : "text-ink-muted hover:bg-cream hover:text-ink"
                  }`}
                >
                  {entry.label}
                </Link>
              ))}
            </div>
          }
        >
          <DataTable
            caption="Homework assignments"
            columns={columns}
            rows={rows}
            getRowKey={(row) => row.id}
            empty={
              <EmptyState
                icon="homework"
                title={active === "all" ? "No homework yet" : `Nothing ${active}`}
                description="Homework set by your teacher appears here with its due date and submission status."
              />
            }
          />
        </Panel>
      </div>
    </>
  );
}
