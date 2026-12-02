import type { Metadata } from "next";
import Link from "next/link";
import { requireStudentPortal } from "@/lib/auth";
import {
  DataTable,
  EmptyState,
  PageHeader,
  Panel,
  StatTile,
  type Column,
} from "@/components/portal/Primitives";
import { Badge } from "@/components/ui/Badge";
import { formatDate, formatTime } from "@/lib/format";
import { attendanceSummary } from "@/lib/portal/overview";
import {
  attendanceCount,
  attendanceHistory,
  type AttendanceRow,
} from "@/lib/portal/student-data";

export const metadata: Metadata = {
  title: "Attendance · Student & Parent Portal",
  robots: { index: false, follow: false },
};

const PAGE_SIZE = 12;

const statusTone = {
  present: "leaf",
  late: "sun",
  absent: "orange",
  excused: "peach",
} as const;

const filters = [
  { key: "", label: "All" },
  { key: "present", label: "Present" },
  { key: "late", label: "Late" },
  { key: "absent", label: "Absent" },
  { key: "excused", label: "Excused" },
];

export default async function AttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; page?: string }>;
}) {
  const { student } = await requireStudentPortal();
  const { status, page } = await searchParams;
  const activeStatus = filters.some((entry) => entry.key === status) ? status : "";
  const current = Math.max(1, Number(page) || 1);
  const offset = (current - 1) * PAGE_SIZE;

  const summary = attendanceSummary(student.id);
  const rows = attendanceHistory(student.id, {
    status: activeStatus || undefined,
    limit: PAGE_SIZE,
    offset,
  });
  const total = attendanceCount(student.id, activeStatus || undefined);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const query = (nextPage: number) =>
    `/portal/student/attendance?${new URLSearchParams({
      ...(activeStatus ? { status: activeStatus } : {}),
      ...(nextPage > 1 ? { page: String(nextPage) } : {}),
    }).toString()}`;

  const columns: Column<AttendanceRow>[] = [
    {
      key: "date",
      header: "Class",
      cell: (row) => (
        <span className="font-medium text-ink">
          {formatDate(row.startsAt)}
          <span className="block text-[0.75rem] font-normal text-ink-muted">
            {formatTime(row.startsAt)} · {row.courseTitle}
          </span>
        </span>
      ),
    },
    { key: "teacher", header: "Teacher", cell: (row) => row.teacherName },
    {
      key: "topic",
      header: "Topic",
      secondary: true,
      cell: (row) => row.topic ?? "—",
    },
    {
      key: "status",
      header: "Status",
      align: "right",
      cell: (row) => (
        <Badge tone={statusTone[row.status as keyof typeof statusTone] ?? "outline"}>
          {row.status}
        </Badge>
      ),
    },
    {
      key: "note",
      header: "Note",
      secondary: true,
      cell: (row) => row.note ?? "—",
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Student & Parent Portal"
        title="Attendance"
        description={`Attendance for ${student.fullName}. Records are marked by the teacher for each class and cannot be edited here.`}
      />

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Attendance rate"
          value={summary.total === 0 ? "—" : `${summary.rate}%`}
          hint={`${summary.present + summary.late} of ${summary.total} classes attended`}
          icon="attendance"
          tone="peach"
        />
        <StatTile label="Present" value={summary.present} icon="attendance" />
        <StatTile label="Late" value={summary.late} tone="cream" />
        <StatTile
          label="Absent / excused"
          value={`${summary.absent} / ${summary.excused}`}
          tone="white"
        />
      </div>

      <div className="mt-6">
        <Panel
          title="History"
          description={`${total} record${total === 1 ? "" : "s"}${activeStatus ? ` marked ${activeStatus}` : ""}.`}
          action={
            <div className="flex flex-wrap gap-1.5">
              {filters.map((filter) => {
                const href = `/portal/student/attendance${
                  filter.key ? `?status=${filter.key}` : ""
                }`;
                const active = activeStatus === filter.key;
                return (
                  <Link
                    key={filter.label}
                    href={href}
                    className={`rounded-pill px-3 py-1.5 text-[0.75rem] font-semibold transition-colors ${
                      active
                        ? "bg-brand/15 text-brand-deep"
                        : "text-ink-muted hover:bg-cream hover:text-ink"
                    }`}
                  >
                    {filter.label}
                  </Link>
                );
              })}
            </div>
          }
        >
          <DataTable
            caption="Attendance history"
            columns={columns}
            rows={rows}
            getRowKey={(row) => row.id}
            empty={
              <EmptyState
                icon="attendance"
                title="No attendance records"
                description="Attendance appears here once your teacher marks a class."
              />
            }
          />

          {pages > 1 && (
            <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-3 text-[0.8125rem]">
              <p className="text-ink-muted">
                Page {current} of {pages}
              </p>
              <div className="flex gap-2">
                {current > 1 && (
                  <Link
                    href={query(current - 1)}
                    className="rounded-pill border border-line px-3 py-1.5 font-semibold text-ink hover:border-brand"
                  >
                    Previous
                  </Link>
                )}
                {current < pages && (
                  <Link
                    href={query(current + 1)}
                    className="rounded-pill border border-line px-3 py-1.5 font-semibold text-ink hover:border-brand"
                  >
                    Next
                  </Link>
                )}
              </div>
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}
