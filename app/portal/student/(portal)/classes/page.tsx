import type { Metadata } from "next";
import { requireStudentPortal } from "@/lib/auth";
import {
  DataTable,
  EmptyState,
  PageHeader,
  Panel,
  type Column,
} from "@/components/portal/Primitives";
import { Badge } from "@/components/ui/Badge";
import { formatDate, formatTime } from "@/lib/format";
import { activeMeetingLink } from "@/lib/portal/meeting";
import { classesForStudent, type PortalSession } from "@/lib/portal/student-data";

export const metadata: Metadata = {
  title: "Classes · Student & Parent Portal",
  robots: { index: false, follow: false },
};

const statusTone = {
  scheduled: "leaf",
  completed: "outline",
  cancelled: "orange",
  rescheduled: "peach",
  missed: "orange",
} as const;

const typeLabel: Record<string, string | null> = {
  regular: null,
  extra: "Extra class",
  reschedule: "Rescheduled",
  trial: "Trial lesson",
};

function columns(): Column<PortalSession>[] {
  return [
    {
      key: "when",
      header: "When",
      cell: (row) => (
        <span className="font-medium text-ink">
          {formatDate(row.startsAt)}
          <span className="block text-[0.75rem] font-normal text-ink-muted">
            {formatTime(row.startsAt)}–{formatTime(row.endsAt)} · {row.location}
          </span>
        </span>
      ),
    },
    {
      key: "course",
      header: "Class",
      cell: (row) => (
        <span>
          <span className="block font-medium text-ink">{row.courseTitle}</span>
          {typeLabel[row.sessionType] && (
            <span className="text-[0.75rem] text-brand-deep">
              {typeLabel[row.sessionType]}
            </span>
          )}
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
      key: "join",
      header: "Join",
      align: "right",
      cell: (row) => {
        const meeting = activeMeetingLink(row);
        if (!meeting) {
          return <span className="text-[0.75rem] text-ink-muted">—</span>;
        }
        return (
          <a
            href={meeting.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center rounded-pill bg-brand px-3 py-1.5 text-[0.75rem] font-semibold text-white"
          >
            Join
          </a>
        );
      },
    },
  ];
}

function StudentClasses({ studentId }: { studentId: string }) {
  const rows = classesForStudent(studentId, { limit: 40, order: "desc" });
  return (
    <DataTable
      caption="Classes for this student"
      columns={columns()}
      rows={rows}
      getRowKey={(row) => row.id}
      empty={
        <EmptyState
          icon="calendar"
          title="No classes scheduled yet"
          description="Your teacher schedules lessons from the teacher portal. They appear here with their joining link."
        />
      }
    />
  );
}

export default async function ClassesPage() {
  const { user, students, student } = await requireStudentPortal();
  const isParent = user.role === "parent";

  return (
    <>
      <PageHeader
        eyebrow="Student & Parent Portal"
        title={isParent ? "My children" : "My classes"}
        description={
          isParent
            ? "Every child's timetable in one place. Joining links appear only for a scheduled class that has not finished."
            : "Your timetable, teacher and joining links. Links appear only for a scheduled class that has not finished."
        }
      />

      {isParent ? (
        <div className="mt-6 space-y-5">
          {students.map((child) => (
            <Panel
              key={child.id}
              title={child.fullName}
              description={`${child.programme} · ${child.level}`}
            >
              <StudentClasses studentId={child.id} />
            </Panel>
          ))}
        </div>
      ) : (
        <div className="mt-6">
          <Panel
            title="All classes"
            description="Most recent first, including upcoming lessons."
          >
            <StudentClasses studentId={student.id} />
          </Panel>
        </div>
      )}
    </>
  );
}
