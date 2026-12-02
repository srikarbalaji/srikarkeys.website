import type { Metadata } from "next";
import Link from "next/link";
import { requireAdminPortal } from "@/lib/auth";
import { listAdminTeachers, type AdminTeacherRow } from "@/lib/admin/accounts";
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
import { ButtonLink } from "@/components/ui/Button";
import { InvitationStatusBadge } from "@/components/admin/InvitationStatus";

export const metadata: Metadata = {
  title: "Teachers · Admin Portal",
  robots: { index: false, follow: false },
};

export default async function AdminTeachersPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; created?: string }>;
}) {
  await requireAdminPortal();
  const { error, created } = await searchParams;
  const teachers = listAdminTeachers();

  const columns: Column<AdminTeacherRow>[] = [
    {
      key: "teacher",
      header: "Teacher",
      cell: (row) => (
        <div>
          <Link
            href={`/portal/admin/teachers/${row.id}`}
            className="font-semibold text-ink underline decoration-transparent underline-offset-4 transition-colors hover:decoration-brand"
          >
            {row.fullName}
          </Link>
          <p className="mt-0.5 text-[0.75rem] text-ink-muted">{row.email}</p>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      secondary: true,
      cell: (row) => row.title ?? "—",
    },
    {
      key: "instruments",
      header: "Instruments",
      secondary: true,
      cell: (row) => row.instruments ?? "—",
    },
    {
      key: "students",
      header: "Students",
      cell: (row) => row.studentCount,
    },
    {
      key: "account",
      header: "Account",
      cell: (row) =>
        row.deactivatedAt ? (
          <Badge tone="outline">Deactivated</Badge>
        ) : (
          <Badge tone="leaf">Active</Badge>
        ),
    },
    {
      key: "invitation",
      header: "Invitation",
      cell: (row) =>
        row.invitationStatus ? (
          <InvitationStatusBadge status={row.invitationStatus} />
        ) : (
          <span className="text-[0.8125rem] text-ink-muted">None</span>
        ),
    },
    {
      key: "open",
      header: "",
      align: "right",
      cell: (row) => (
        <Link
          href={`/portal/admin/teachers/${row.id}`}
          className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
        >
          Manage
        </Link>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="People"
        title="Teachers"
        description="Teaching accounts and their assigned students. Teachers never see fees or other teachers' students."
        actions={
          <ButtonLink href="/portal/admin/teachers/new" variant="primary" size="md">
            Add teacher
          </ButtonLink>
        }
      />

      {created === "1" && (
        <div className="mt-5">
          <Alert tone="success" title="Teacher created">
            The account stays inactive until the invitation is accepted.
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

      <div className="mt-6">
        <Panel
          title={`${teachers.length} teacher${teachers.length === 1 ? "" : "s"}`}
          description="Accounts, assignments and invitation status."
        >
          <DataTable
            caption="All teacher records"
            columns={columns}
            rows={teachers}
            getRowKey={(row) => row.id}
            empty={
              <EmptyState
                icon="shield"
                title="No teachers yet"
                description="Create the first teacher account and invitation."
                action={
                  <ButtonLink href="/portal/admin/teachers/new">
                    Add teacher
                  </ButtonLink>
                }
              />
            }
          />
        </Panel>
      </div>
    </>
  );
}
