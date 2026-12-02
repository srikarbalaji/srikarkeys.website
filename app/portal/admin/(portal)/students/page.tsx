import type { Metadata } from "next";
import Link from "next/link";
import { requireAdminPortal } from "@/lib/auth";
import { invitationCounts, listAdminStudents } from "@/lib/admin/accounts";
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
import { InvitationStatusBadge } from "@/components/admin/InvitationStatus";
import { formatShortDate } from "@/lib/format";
import type { AdminStudentRow } from "@/lib/admin/accounts";

export const metadata: Metadata = {
  title: "Students · Admin Portal",
  robots: { index: false, follow: false },
};

export default async function AdminStudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; created?: string }>;
}) {
  await requireAdminPortal();
  const { error, created } = await searchParams;
  const students = listAdminStudents();
  const counts = invitationCounts();

  const columns: Column<AdminStudentRow>[] = [
    {
      key: "student",
      header: "Student",
      cell: (row) => (
        <div>
          <Link
            href={`/portal/admin/students/${row.id}`}
            className="font-semibold text-ink underline decoration-transparent underline-offset-4 transition-colors hover:decoration-brand"
          >
            {row.fullName}
          </Link>
          <p className="mt-0.5 text-[0.75rem] text-ink-muted">{row.email}</p>
        </div>
      ),
    },
    {
      key: "programme",
      header: "Programme",
      cell: (row) => (
        <div>
          <p className="text-ink">{row.programme}</p>
          <p className="text-[0.75rem] text-ink-muted">{row.level}</p>
        </div>
      ),
    },
    {
      key: "teachers",
      header: "Teacher",
      secondary: true,
      cell: (row) => row.teachers ?? "Not assigned",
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
          <div className="space-y-1">
            <InvitationStatusBadge status={row.invitationStatus} />
            {row.invitationStatus === "pending" && row.invitationExpiresAt && (
              <p className="text-[0.7rem] text-ink-muted">
                until {formatShortDate(row.invitationExpiresAt)}
              </p>
            )}
          </div>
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
          href={`/portal/admin/students/${row.id}`}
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
        title="Students"
        description="Create accounts, invite families and manage access. Accounts are activated only by accepting their invitation."
        actions={
          <>
            <ButtonLink href="/portal/admin/invitations" variant="secondary" size="md">
              Invitations
            </ButtonLink>
            <ButtonLink href="/portal/admin/students/new" variant="primary" size="md">
              Add student
            </ButtonLink>
          </>
        }
      />

      {created === "1" && (
        <div className="mt-5">
          <Alert tone="success" title="Student created">
            The account exists but stays inactive until the invitation is
            accepted. Use Invitations to resend or copy a fresh link.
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

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <StatTile
          label="Student records"
          value={students.length}
          hint="All records, active and deactivated"
          icon="users"
        />
        <StatTile
          label="Pending invitations"
          value={counts.pending}
          hint="Student, teacher and parent links"
          icon="enquiries"
          tone="peach"
          href="/portal/admin/invitations"
        />
        <StatTile
          label="Accepted invitations"
          value={counts.accepted}
          hint="Accounts activated by their owner"
          icon="shield"
          tone="leaf"
          href="/portal/admin/invitations"
        />
      </div>

      <div className="mt-5">
        <Panel
          title={`${students.length} student${students.length === 1 ? "" : "s"}`}
          description="Every record comes from the academy database."
        >
          <DataTable
            caption="All student records"
            columns={columns}
            rows={students}
            getRowKey={(row) => row.id}
            empty={
              <EmptyState
                icon="users"
                title="No students yet"
                description="Create the first student account and invitation."
                action={
                  <ButtonLink href="/portal/admin/students/new">
                    Add student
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
