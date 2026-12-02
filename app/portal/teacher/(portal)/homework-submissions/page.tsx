import type { Metadata } from "next";
import Link from "next/link";
import { requireTeacherPortal } from "@/lib/auth";
import {
  Alert,
  DataTable,
  EmptyState,
  PageHeader,
  Panel,
  StatTile,
  type Column,
} from "@/components/portal/Primitives";
import { SubmissionBadge } from "@/components/portal/TeacherBadges";
import { Badge } from "@/components/ui/Badge";
import { formatDateTime } from "@/lib/format";
import {
  submissionInbox,
  submissionInboxCounts,
  type SubmissionRow,
} from "@/lib/portal/teacher-data";
import { teacherErrorMessage } from "@/lib/portal/teacher-messages";

export const metadata: Metadata = {
  title: "Homework Submissions · Teacher Portal",
  robots: { index: false, follow: false },
};

const filters = [
  { key: "submitted", label: "Waiting for review" },
  { key: "reviewed", label: "Reviewed" },
  { key: "all", label: "All submissions" },
];

export default async function HomeworkSubmissionsPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string; reviewed?: string; error?: string }>;
}) {
  const { teacher } = await requireTeacherPortal();
  const { filter, reviewed, error } = await searchParams;
  const active =
    filter === "reviewed" || filter === "all" ? filter : "submitted";

  const rows = submissionInbox(teacher.id, { filter: active });
  const counts = submissionInboxCounts(teacher.id);

  const columns: Column<SubmissionRow>[] = [
    {
      key: "student",
      header: "Student",
      cell: (row) => (
        <span>
          <Link
            href={`/portal/teacher/students/${row.studentId}`}
            className="font-semibold text-ink underline decoration-line underline-offset-4 hover:decoration-brand"
          >
            {row.studentName}
          </Link>
          <span className="block text-[0.75rem] text-ink-muted">
            {row.homeworkTitle}
          </span>
        </span>
      ),
    },
    {
      key: "submitted",
      header: "Submitted",
      cell: (row) =>
        row.submittedAt ? formatDateTime(row.submittedAt) : "—",
    },
    {
      key: "work",
      header: "Work",
      secondary: true,
      cell: (row) => (
        <span className="inline-flex flex-wrap items-center gap-1.5">
          {row.submissionNote && <Badge tone="outline">Note</Badge>}
          {row.submissionFileId && <Badge tone="peach">File</Badge>}
          {!row.submissionNote && !row.submissionFileId && "—"}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => <SubmissionBadge status={row.status} />,
    },
    {
      key: "feedback",
      header: "Feedback",
      secondary: true,
      cell: (row) =>
        row.teacherComment ? (
          <span className="line-clamp-2">{row.teacherComment}</span>
        ) : (
          "—"
        ),
    },
    {
      key: "open",
      header: "",
      align: "right",
      cell: (row) => (
        <Link
          href={`/portal/teacher/homework/${row.homeworkId}`}
          className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
        >
          Review
        </Link>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Teaching"
        title="Homework submissions"
        description="Student work for homework you set. Open an assignment to read the note, view the file and record feedback."
      />

      {reviewed === "1" && (
        <div className="mt-5">
          <Alert tone="success" title="Submission reviewed">
            The student and their linked parent can see your feedback and the new
            status.
          </Alert>
        </div>
      )}
      {reviewed === "returned" && (
        <div className="mt-5">
          <Alert tone="warning" title="Returned for rework">
            The submission is open again for the student, with your comment.
          </Alert>
        </div>
      )}
      {error && (
        <div className="mt-5">
          <Alert tone="error" title="Review not saved">
            {teacherErrorMessage(error)}
          </Alert>
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Waiting for review"
          value={counts.waiting}
          hint="Submitted by your students"
          icon="inbox"
          tone={counts.waiting > 0 ? "cream" : "white"}
        />
        <StatTile
          label="Reviewed"
          value={counts.reviewed}
          hint="Feedback completed"
          icon="attendance"
        />
        <StatTile
          label="Feedback given"
          value={counts.reviewed}
          hint="Visible to families"
          icon="reports"
          tone="peach"
        />
        <StatTile
          label="Privacy"
          value="Private"
          hint="Files need a signed-in session"
          icon="shield"
        />
      </div>

      <div className="mt-5">
        <Panel
          title="Submissions"
          description="Only submissions on homework you created are listed."
          action={
            <div className="flex flex-wrap gap-1.5">
              {filters.map((entry) => (
                <Link
                  key={entry.key}
                  href={`/portal/teacher/homework-submissions${
                    entry.key === "submitted" ? "" : `?filter=${entry.key}`
                  }`}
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
            caption="Homework submissions from your students"
            columns={columns}
            rows={rows}
            getRowKey={(row) => row.id}
            empty={
              <EmptyState
                icon="inbox"
                title={
                  active === "submitted"
                    ? "Nothing waiting for review"
                    : "No submissions in this view"
                }
                description="When a student submits work it appears here, with their note and any file."
              />
            }
          />
        </Panel>
      </div>

      <p className="mt-4 text-[0.75rem] leading-relaxed text-ink-muted">
        Returned work can be submitted again. Reviewed work is closed for
        resubmission and stays visible to the family.
      </p>
    </>
  );
}
