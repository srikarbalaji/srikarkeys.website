import type { Metadata } from "next";
import Link from "next/link";
import { requireTeacherPortal } from "@/lib/auth";
import {
  DataTable,
  EmptyState,
  PageHeader,
  Panel,
  type Column,
} from "@/components/portal/Primitives";
import { formatDate } from "@/lib/format";
import type { PortalStudent } from "@/lib/auth";

export const metadata: Metadata = {
  title: "My Students · Teacher Portal",
  robots: { index: false, follow: false },
};

export default async function TeacherStudentsPage() {
  const { students } = await requireTeacherPortal();

  const columns: Column<PortalStudent>[] = [
    {
      key: "name",
      header: "Student",
      cell: (row) => <span className="font-semibold text-ink">{row.fullName}</span>,
    },
    { key: "programme", header: "Programme", cell: (row) => row.programme },
    { key: "level", header: "Level", cell: (row) => row.level },
    {
      key: "joined",
      header: "Joined",
      secondary: true,
      cell: (row) => formatDate(row.joinedOn),
    },
    {
      key: "open",
      header: "",
      align: "right",
      cell: (row) => (
        <Link
          href={`/portal/teacher/students/${row.id}`}
          className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
        >
          Open record
        </Link>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Teacher Portal"
        title="My students"
        description="Only students assigned to your teaching account appear here. Access is checked on the server for every record."
      />

      <div className="mt-6">
        <Panel title={`${students.length} assigned`}>
          <DataTable
            caption="Students assigned to your teaching account"
            columns={columns}
            rows={students}
            getRowKey={(row) => row.id}
            empty={
              <EmptyState
                icon="users"
                title="No students assigned yet"
                description="The academy administrator links students to your teaching account. Once assigned, they appear here with their records."
              />
            }
          />
        </Panel>
      </div>
    </>
  );
}
