import type { Metadata } from "next";
import Link from "next/link";
import { requireAdminPortal } from "@/lib/auth";
import { listAdminCourses, type AdminCourseRow } from "@/lib/admin/courses";
import { adminErrorMessage } from "@/lib/admin/messages";
import {
  Alert,
  DataTable,
  EmptyState,
  PageHeader,
  Panel,
  StatTile,
  type Column,
} from "@/components/portal/Primitives";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { formatMoney } from "@/lib/format";

export const metadata: Metadata = {
  title: "Courses · Admin Portal",
  robots: { index: false, follow: false },
};

export default async function AdminCoursesPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
    error?: string;
    created?: string;
    saved?: string;
  }>;
}) {
  await requireAdminPortal();
  const { q, status, error, created, saved } = await searchParams;
  const search = (q ?? "").trim();
  const activeStatus = status === "active" || status === "inactive" ? status : "";
  const courses = listAdminCourses({
    q: search || undefined,
    status: activeStatus || undefined,
  });

  const all = listAdminCourses();
  const activeCount = all.filter((course) => course.isActive === 1).length;
  const enrollments = all.reduce((sum, course) => sum + course.activeEnrollments, 0);

  const columns: Column<AdminCourseRow>[] = [
    {
      key: "course",
      header: "Course",
      cell: (row) => (
        <div className="min-w-0">
          <Link
            href={`/portal/admin/courses/${row.id}`}
            className="font-semibold text-ink underline decoration-transparent underline-offset-4 transition-colors hover:decoration-brand"
          >
            {row.title}
          </Link>
          {row.description && (
            <p className="mt-0.5 line-clamp-1 max-w-[52ch] text-[0.75rem] text-ink-muted">
              {row.description}
            </p>
          )}
          <p className="mt-1 flex flex-wrap gap-1.5">
            <Badge tone="outline">{row.level}</Badge>
            {row.instrument && <Badge tone="peach">{row.instrument}</Badge>}
          </p>
        </div>
      ),
    },
    {
      key: "students",
      header: "Students",
      cell: (row) => (
        <span>
          <span className="block font-medium text-ink">{row.activeEnrollments}</span>
          <span className="block text-[0.75rem] text-ink-muted">
            {row.activeEnrollments === 1 ? "active enrolment" : "active enrolments"}
          </span>
        </span>
      ),
    },
    {
      key: "teachers",
      header: "Teachers",
      secondary: true,
      cell: (row) => row.teachers ?? "Not assigned",
    },
    {
      key: "lessons",
      header: "Lesson",
      secondary: true,
      cell: (row) => `${row.durationMinutes} min · ${formatMoney(row.feePaise)}`,
    },
    {
      key: "status",
      header: "Status",
      align: "right",
      cell: (row) => (
        <Badge tone={row.isActive ? "leaf" : "outline"}>
          {row.isActive ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      key: "open",
      header: "",
      align: "right",
      cell: (row) => (
        <Link
          href={`/portal/admin/courses/${row.id}`}
          className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
        >
          Manage
        </Link>
      ),
    },
  ];

  const filtered = Boolean(search || activeStatus);

  return (
    <>
      <PageHeader
        eyebrow="Library"
        title="Courses"
        description="The academy catalogue. Courses hold the level, lesson length and fee that enrolments and classes refer to."
        actions={
          <ButtonLink href="/portal/admin/courses/new">Add course</ButtonLink>
        }
      />

      {created === "1" && (
        <div className="mt-5">
          <Alert tone="success" title="Course created">
            It is now in the catalogue. Enrol students from their record.
          </Alert>
        </div>
      )}
      {saved === "1" && (
        <div className="mt-5">
          <Alert tone="success" title="Course updated">
            Your changes are saved.
          </Alert>
        </div>
      )}
      {error && (
        <div className="mt-5">
          <Alert tone="error" title="Action not completed">
            {adminErrorMessage(error)}
          </Alert>
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Courses" value={all.length} icon="courses" hint="Every course, active and inactive" />
        <StatTile label="Active" value={activeCount} tone="leaf" hint="Offered to new enrolments" />
        <StatTile
          label="Inactive"
          value={all.length - activeCount}
          hint="Kept with their history"
        />
        <StatTile
          label="Active enrolments"
          value={enrollments}
          tone="peach"
          hint="Across all courses"
        />
      </div>

      <form
        method="get"
        role="search"
        className="mt-5 flex flex-wrap items-end gap-3 rounded-card border border-line bg-white p-4"
      >
        <label className="min-w-[14rem] flex-1">
          <span className="text-[0.75rem] font-semibold uppercase tracking-[0.08em] text-ink-muted">
            Search
          </span>
          <input
            type="search"
            name="q"
            defaultValue={search}
            placeholder="Title, level, instrument or description"
            className="mt-1 block w-full rounded-xl border border-line bg-white px-3 py-2 text-[0.875rem] text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
        </label>
        <label>
          <span className="text-[0.75rem] font-semibold uppercase tracking-[0.08em] text-ink-muted">
            Status
          </span>
          <select
            name="status"
            defaultValue={activeStatus}
            className="mt-1 block rounded-xl border border-line bg-white px-3 py-2 text-[0.875rem] text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          >
            <option value="">All courses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </label>
        <button
          type="submit"
          className="rounded-pill bg-brand px-4 py-2 text-[0.875rem] font-semibold text-white hover:bg-brand-deep"
        >
          Filter
        </button>
        {filtered && (
          <Link
            href="/portal/admin/courses"
            className="rounded-pill border border-line px-4 py-2 text-[0.875rem] font-semibold text-ink hover:border-brand"
          >
            Clear
          </Link>
        )}
      </form>

      <div className="mt-5">
        <Panel
          title={`${courses.length} course${courses.length === 1 ? "" : "s"}`}
          description="Deactivating a course never removes its students or classes."
        >
          <DataTable
            caption="Academy courses"
            columns={columns}
            rows={courses}
            getRowKey={(row) => row.id}
            empty={
              <EmptyState
                icon="courses"
                title={filtered ? "No courses match" : "No courses yet"}
                description={
                  filtered
                    ? "Try a different search or status."
                    : "Create the first course in the academy catalogue."
                }
                action={<ButtonLink href="/portal/admin/courses/new">Add course</ButtonLink>}
              />
            }
          />
        </Panel>
      </div>
    </>
  );
}
