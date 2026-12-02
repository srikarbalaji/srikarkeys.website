import type { Metadata } from "next";
import Link from "next/link";
import { requireAdminPortal } from "@/lib/auth";
import {
  HOME_WORK_FILTERS,
  adminHomeworkCounts,
  adminHomeworkFilterOptions,
  listAdminHomework,
  type AdminHomeworkRow,
} from "@/lib/admin/homework";
import {
  DataTable,
  EmptyState,
  PageHeader,
  Panel,
  StatTile,
  type Column,
} from "@/components/portal/Primitives";
import { HomeworkCategoryBadge } from "@/components/portal/TeacherBadges";
import { formatShortDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Homework · Admin Portal",
  robots: { index: false, follow: false },
};

const filterLabels: Record<string, string> = {
  all: "All",
  open: "Open work",
  review: "To review",
  overdue: "Overdue",
};

export default async function AdminHomeworkPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; teacher?: string; course?: string; filter?: string }>;
}) {
  await requireAdminPortal();
  const params = await searchParams;
  const search = (params.q ?? "").trim();
  const teacherId = (params.teacher ?? "").trim();
  const courseId = (params.course ?? "").trim();
  const filter = (HOME_WORK_FILTERS as readonly string[]).includes(params.filter ?? "")
    ? params.filter!
    : "all";

  const options = adminHomeworkFilterOptions();
  const rows = listAdminHomework({
    q: search || undefined,
    teacherId: teacherId || undefined,
    courseId: courseId || undefined,
    filter,
  });
  const counts = adminHomeworkCounts();
  const filtered = Boolean(search || teacherId || courseId) || filter !== "all";

  const columns: Column<AdminHomeworkRow>[] = [
    {
      key: "assignment",
      header: "Assignment",
      cell: (row) => (
        <span>
          <Link
            href={`/portal/admin/homework/${row.id}`}
            className="font-semibold text-ink underline decoration-transparent underline-offset-4 transition-colors hover:decoration-brand"
          >
            {row.title}
          </Link>
          <span className="mt-1 flex flex-wrap items-center gap-2 text-[0.75rem] text-ink-muted">
            {row.courseTitle}
            <HomeworkCategoryBadge category={row.category} />
          </span>
        </span>
      ),
    },
    { key: "teacher", header: "Teacher", cell: (row) => row.teacherName },
    {
      key: "issued",
      header: "Issued",
      secondary: true,
      cell: (row) => formatShortDate(row.issuedOn ?? row.createdAt),
    },
    {
      key: "due",
      header: "Due",
      cell: (row) => formatShortDate(row.dueAt),
    },
    {
      key: "progress",
      header: "Submissions",
      cell: (row) => (
        <span>
          <span className="block text-ink">
            {row.submittedCount} of {row.assignedCount} submitted
          </span>
          <span className="text-[0.75rem] text-ink-muted">
            {row.reviewedCount} reviewed
            {row.overdueCount > 0 ? ` · ${row.overdueCount} overdue` : ""}
          </span>
        </span>
      ),
    },
    {
      key: "open",
      header: "",
      align: "right",
      cell: (row) => (
        <Link
          href={`/portal/admin/homework/${row.id}`}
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
        eyebrow="Teaching"
        title="Homework"
        description="Every assignment in the academy, with its students and submission state. Teachers set and review the work; this view is for oversight and follow-up."
      />

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Assignments"
          value={counts.total}
          hint="Across all teachers"
          icon="homework"
          tone="peach"
        />
        <StatTile
          label="Awaiting review"
          value={counts.awaitingReview}
          hint="Student submissions"
          icon="inbox"
          tone={counts.awaitingReview > 0 ? "cream" : "white"}
          href="/portal/admin/homework?filter=review"
        />
        <StatTile
          label="Reviewed"
          value={counts.reviewed}
          hint="Feedback completed"
          icon="attendance"
        />
        <StatTile
          label="Overdue"
          value={counts.overdue}
          hint="Past due, not submitted"
          icon="calendar"
          tone={counts.overdue > 0 ? "cream" : "white"}
          href="/portal/admin/homework?filter=overdue"
        />
      </div>

      <form
        method="get"
        role="search"
        className="mt-5 grid gap-3 rounded-card border border-line bg-white p-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <label>
          <span className="text-[0.75rem] font-semibold uppercase tracking-[0.08em] text-ink-muted">
            Search
          </span>
          <input
            type="search"
            name="q"
            defaultValue={search}
            placeholder="Title, teacher or course"
            className="mt-1 block w-full rounded-xl border border-line bg-white px-3 py-2 text-[0.875rem] text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
        </label>
        <label>
          <span className="text-[0.75rem] font-semibold uppercase tracking-[0.08em] text-ink-muted">
            Teacher
          </span>
          <select
            name="teacher"
            defaultValue={teacherId}
            className="mt-1 block w-full rounded-xl border border-line bg-white px-3 py-2 text-[0.875rem] text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          >
            <option value="">All teachers</option>
            {options.teachers.map((teacher) => (
              <option key={teacher.id} value={teacher.id}>
                {teacher.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="text-[0.75rem] font-semibold uppercase tracking-[0.08em] text-ink-muted">
            Course
          </span>
          <select
            name="course"
            defaultValue={courseId}
            className="mt-1 block w-full rounded-xl border border-line bg-white px-3 py-2 text-[0.875rem] text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          >
            <option value="">All courses</option>
            {options.courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.title}
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-end gap-2">
          <input type="hidden" name="filter" value={filter} />
          <button
            type="submit"
            className="rounded-pill bg-brand px-4 py-2 text-[0.875rem] font-semibold text-white hover:bg-brand-deep"
          >
            Filter
          </button>
          {filtered && (
            <Link
              href="/portal/admin/homework"
              className="rounded-pill border border-line px-4 py-2 text-[0.875rem] font-semibold text-ink hover:border-brand"
            >
              Clear
            </Link>
          )}
        </div>
      </form>

      <div className="mt-5">
        <Panel
          title={`${rows.length} assignment${rows.length === 1 ? "" : "s"}`}
          description="Newest first. Set and reviewed by teachers; read-only here."
          action={
            <div className="flex flex-wrap gap-1.5">
              {HOME_WORK_FILTERS.map((entry) => (
                <Link
                  key={entry}
                  href={`/portal/admin/homework${
                    entry === "all" ? "" : `?filter=${entry}`
                  }`}
                  className={`rounded-pill px-3 py-1.5 text-[0.75rem] font-semibold transition-colors ${
                    filter === entry
                      ? "bg-brand/15 text-brand-deep"
                      : "text-ink-muted hover:bg-cream hover:text-ink"
                  }`}
                >
                  {filterLabels[entry]}
                </Link>
              ))}
            </div>
          }
        >
          <DataTable
            caption="Homework across the academy"
            columns={columns}
            rows={rows}
            getRowKey={(row) => row.id}
            empty={
              <EmptyState
                icon="homework"
                title={filtered ? "No homework matches" : "No homework yet"}
                description={
                  filtered
                    ? "Try a different teacher, course or view."
                    : "Homework appears here as teachers set it for their students."
                }
              />
            }
          />
        </Panel>
      </div>
    </>
  );
}
