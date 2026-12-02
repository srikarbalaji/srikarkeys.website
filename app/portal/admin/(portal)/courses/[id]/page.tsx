import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdminPortal } from "@/lib/auth";
import {
  adminCourse,
  courseEnrollments,
  courseLevelOptions,
  courseTeachers,
  courseSessionCounts,
  type CourseEnrollment,
} from "@/lib/admin/courses";
import { adminErrorMessage } from "@/lib/admin/messages";
import {
  Alert,
  DataTable,
  EmptyState,
  PageHeader,
  Panel,
  type Column,
} from "@/components/portal/Primitives";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { CourseEditor } from "@/components/admin/CourseEditor";
import { formatShortDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Course · Admin Portal",
  robots: { index: false, follow: false },
};

const enrollmentTone = {
  active: "leaf",
  paused: "sun",
  completed: "outline",
} as const;

export default async function CourseDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; saved?: string; activated?: string }>;
}) {
  await requireAdminPortal();
  const { id } = await params;
  const { error, saved, activated } = await searchParams;

  const course = adminCourse(id);
  if (!course) notFound();

  const enrollments = courseEnrollments(course.id);
  const teachers = courseTeachers(course.id);
  const counts = courseSessionCounts(course.id);

  const notice =
    saved === "1"
      ? "Your changes are saved."
      : activated === "1"
        ? "The course is active and offered to new enrolments."
        : activated === "0"
          ? "The course is inactive. Its students and classes are unchanged."
          : undefined;

  const columns: Column<CourseEnrollment>[] = [
    {
      key: "student",
      header: "Student",
      cell: (row) => (
        <Link
          href={`/portal/admin/students/${row.studentId}`}
          className="font-semibold text-ink underline decoration-transparent underline-offset-4 transition-colors hover:decoration-brand"
        >
          {row.studentName}
        </Link>
      ),
    },
    { key: "level", header: "Level", secondary: true, cell: (row) => row.level },
    {
      key: "teacher",
      header: "Teacher",
      cell: (row) => row.teacherName ?? "Not assigned",
    },
    {
      key: "started",
      header: "Started",
      secondary: true,
      cell: (row) => formatShortDate(row.startedOn),
    },
    {
      key: "status",
      header: "Enrolment",
      align: "right",
      cell: (row) => (
        <Badge tone={enrollmentTone[row.status as keyof typeof enrollmentTone] ?? "outline"}>
          {row.status}
        </Badge>
      ),
    },
  ];

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2 text-[0.8125rem] text-ink-muted">
        <Link href="/portal/admin/courses" className="hover:text-ink">
          Courses
        </Link>
        <span aria-hidden>/</span>
        <span className="truncate text-ink">{course.title}</span>
      </div>

      <PageHeader
        eyebrow="Library"
        title={course.title}
        description={course.description ?? "No description has been written yet."}
        actions={
          <Badge tone={course.isActive ? "leaf" : "outline"}>
            {course.isActive ? "Active" : "Inactive"}
          </Badge>
        }
      />

      {notice && (
        <div className="mt-5">
          <Alert tone="success" title="Saved">
            {notice}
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

      <div className="mt-6 grid gap-5 xl:grid-cols-[1.3fr_1fr]">
        <CourseEditor
          course={course}
          levels={courseLevelOptions()}
          error={error ? adminErrorMessage(error) : undefined}
        />

        <div className="space-y-5">
          <Panel title="Availability">
            <div className="px-5 py-5 text-[0.875rem]">
              <p className="text-ink-muted">
                {course.isActive
                  ? "This course is offered to new enrolments and appears in the public catalogue."
                  : "This course is hidden from the public catalogue and from new enrolments. Existing records are kept."}
              </p>
              <form action="/api/portal/admin/courses" method="post" className="mt-4">
                <input type="hidden" name="id" value={course.id} />
                <input
                  type="hidden"
                  name="action"
                  value={course.isActive ? "deactivate" : "activate"}
                />
                <input type="hidden" name="return_to" value={`/portal/admin/courses/${course.id}`} />
                <Button type="submit" variant="secondary" size="sm">
                  {course.isActive ? "Deactivate course" : "Activate course"}
                </Button>
              </form>
            </div>
          </Panel>

          <Panel title="Teachers">
            {teachers.length === 0 ? (
              <p className="px-5 py-6 text-[0.875rem] leading-relaxed text-ink-muted">
                No teacher is linked to this course yet. Assign teachers to the
                student, or schedule a class, and they appear here.
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {teachers.map((teacher) => (
                  <li
                    key={teacher.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-5 py-3"
                  >
                    <span>
                      <Link
                        href={`/portal/admin/teachers/${teacher.id}`}
                        className="text-[0.875rem] font-semibold text-ink underline decoration-transparent underline-offset-4 transition-colors hover:decoration-brand"
                      >
                        {teacher.name}
                      </Link>
                      {teacher.instruments && (
                        <span className="block text-[0.75rem] text-ink-muted">
                          {teacher.instruments}
                        </span>
                      )}
                    </span>
                    <span className="text-[0.75rem] text-ink-muted">
                      {teacher.sessions} class{teacher.sessions === 1 ? "" : "es"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Classes">
            <dl className="space-y-3 px-5 py-5 text-[0.875rem]">
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-ink-muted">Scheduled ahead</dt>
                <dd className="font-medium text-ink">{counts.upcoming}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-ink-muted">Classes recorded</dt>
                <dd className="font-medium text-ink">{counts.total}</dd>
              </div>
            </dl>
            <div className="border-t border-line px-5 py-3">
              <Link
                href={`/portal/admin/classes?course=${course.id}`}
                className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
              >
                View this course&apos;s classes →
              </Link>
            </div>
          </Panel>
        </div>
      </div>

      <div className="mt-5">
        <Panel
          title={`${enrollments.length} enrolment${enrollments.length === 1 ? "" : "s"}`}
          description="Students are enrolled and unenrolled from their own record; nothing here removes an enrolment."
        >
          <DataTable
            caption="Students enrolled in this course"
            columns={columns}
            rows={enrollments}
            getRowKey={(row) => row.id}
            empty={
              <EmptyState
                icon="users"
                title="No students enrolled"
                description="Open a student record to enrol them in this course."
              />
            }
          />
        </Panel>
      </div>
    </>
  );
}
