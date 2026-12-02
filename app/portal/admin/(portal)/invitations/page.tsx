import type { Metadata } from "next";
import Link from "next/link";
import { requireAdminPortal } from "@/lib/auth";
import { invitationCounts } from "@/lib/admin/accounts";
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
import { buttonClass } from "@/components/ui/Button";
import { InvitationStatusBadge } from "@/components/admin/InvitationStatus";
import { formatShortDate } from "@/lib/format";
import {
  effectiveStatus,
  listInvitations,
  type InvitationListRow,
} from "@/lib/invitations/store";

export const metadata: Metadata = {
  title: "Invitations · Admin Portal",
  robots: { index: false, follow: false },
};

const filters = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "accepted", label: "Accepted" },
  { key: "expired", label: "Expired" },
  { key: "revoked", label: "Revoked" },
] as const;

const roleLabels: Record<string, string> = {
  student: "Student",
  parent: "Parent",
  teacher: "Teacher",
  admin: "Administrator",
};

export default async function AdminInvitationsPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string;
    error?: string;
    mail?: string;
    revoked?: string;
  }>;
}) {
  await requireAdminPortal();
  const query = await searchParams;
  const activeFilter = filters.some((entry) => entry.key === query.status)
    ? (query.status as string)
    : "all";

  const all = listInvitations(200).map((row) => ({
    ...row,
    effective: effectiveStatus(row),
  }));

  const rows =
    activeFilter === "all"
      ? all
      : activeFilter === "revoked"
        ? all.filter((row) => row.effective === "revoked" || row.effective === "superseded")
        : all.filter((row) => row.effective === activeFilter);

  const counts = invitationCounts();

  const columns: Column<(typeof rows)[number]>[] = [
    {
      key: "person",
      header: "Recipient",
      cell: (row) => (
        <div>
          <p className="font-semibold text-ink">{row.userName}</p>
          <p className="mt-0.5 text-[0.75rem] text-ink-muted">{row.email}</p>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      secondary: true,
      cell: (row) => roleLabels[row.userRole] ?? row.userRole,
    },
    {
      key: "kind",
      header: "Type",
      cell: (row) => (row.kind === "reset" ? "Password reset" : "Account"),
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => <InvitationStatusBadge status={row.effective} />,
    },
    {
      key: "created",
      header: "Created",
      secondary: true,
      cell: (row) => formatShortDate(row.createdAt),
    },
    {
      key: "expires",
      header: "Expires",
      cell: (row) =>
        row.effective === "accepted" && row.acceptedAt
          ? `Used ${formatShortDate(row.acceptedAt)}`
          : formatShortDate(row.expiresAt),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (row) => {
        if (row.effective === "accepted" || row.effective === "revoked" || row.effective === "superseded") {
          return (
            <span className="text-[0.75rem] text-ink-muted">
              {row.effective === "accepted" ? "Completed" : "Closed"}
            </span>
          );
        }
        return (
          <div className="flex flex-wrap justify-end gap-2">
            <form action={`/api/portal/admin/invitations/${row.id}`} method="post">
              <input type="hidden" name="action" value="email" />
              <input type="hidden" name="return_to" value={`/portal/admin/invitations?status=${activeFilter}`} />
              <button type="submit" className={buttonClass("secondary", "sm")}>
                Send email
              </button>
            </form>
            <form action={`/api/portal/admin/invitations/${row.id}`} method="post">
              <input type="hidden" name="action" value="link" />
              <input type="hidden" name="return_to" value={`/portal/admin/invitations?status=${activeFilter}`} />
              <button type="submit" className={buttonClass("secondary", "sm")}>
                New link
              </button>
            </form>
            <form action={`/api/portal/admin/invitations/${row.id}`} method="post">
              <input type="hidden" name="action" value="revoke" />
              <input type="hidden" name="return_to" value={`/portal/admin/invitations?status=${activeFilter}`} />
              <button
                type="submit"
                className="rounded text-[0.8125rem] font-semibold text-ink-muted underline decoration-line underline-offset-4 hover:text-brand-deep"
              >
                Revoke
              </button>
            </form>
          </div>
        );
      },
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="People"
        title="Invitations"
        description="Every link is hashed at rest, single use and time limited. Issuing a new link replaces the previous one immediately."
        actions={
          <>
            <Link href="/portal/admin/students/new" className={buttonClass("secondary", "md")}>
              Add student
            </Link>
            <Link href="/portal/admin/teachers/new" className={buttonClass("primary", "md")}>
              Add teacher
            </Link>
          </>
        }
      />

      {query.error && (
        <div className="mt-5">
          <Alert tone="error" title="Action not completed">
            {adminErrorMessage(query.error)}
          </Alert>
        </div>
      )}
      {query.revoked === "1" && (
        <div className="mt-5">
          <Alert tone="warning" title="Invitation revoked">
            The link no longer works for anyone.
          </Alert>
        </div>
      )}
      {query.mail && (
        <div className="mt-5">
          <Alert
            tone={query.mail === "sent" ? "success" : "warning"}
            title={query.mail === "sent" ? "Invitation email sent" : "Email not delivered"}
          >
            {query.mail === "sent"
              ? "The provider accepted the message."
              : "Email delivery is unavailable. Use New link to copy a working link instead."}
          </Alert>
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Pending" value={counts.pending} hint="Valid, waiting to be used" icon="enquiries" tone="peach" />
        <StatTile label="Accepted" value={counts.accepted} hint="Accounts activated" icon="shield" tone="leaf" />
        <StatTile label="Expired" value={counts.expired} hint="Past their expiry date" icon="calendar" />
        <StatTile label="Revoked" value={counts.revoked} hint="Withdrawn or replaced" icon="close" />
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {filters.map((filter) => (
          <Link
            key={filter.key}
            href={
              filter.key === "all"
                ? "/portal/admin/invitations"
                : `/portal/admin/invitations?status=${filter.key}`
            }
            aria-current={activeFilter === filter.key ? "page" : undefined}
            className={
              activeFilter === filter.key
                ? "rounded-pill bg-ink px-4 py-2 text-[0.8125rem] font-semibold text-cream"
                : "rounded-pill border border-line bg-white px-4 py-2 text-[0.8125rem] font-semibold text-ink-muted transition-colors hover:border-brand hover:text-ink"
            }
          >
            {filter.label}
          </Link>
        ))}
      </div>

      <div className="mt-4">
        <Panel
          title={`${rows.length} invitation${rows.length === 1 ? "" : "s"}`}
          description="Newest first. The raw token is never stored, so links are reissued rather than re-read."
        >
          <DataTable
            caption="Account and reset invitations"
            columns={columns}
            rows={rows}
            getRowKey={(row) => row.id}
            empty={
              <EmptyState
                icon="enquiries"
                title="No invitations in this view"
                description="Create a student or teacher account to issue the first invitation."
              />
            }
          />
        </Panel>
      </div>

      <p className="mt-4 text-[0.75rem] leading-relaxed text-ink-muted">
        <Badge tone="outline">Security</Badge>{" "}
        Only a SHA-256 hash of each token is stored. Invitation links are shown
        once when issued; “New link” generates a replacement and disables the old
        link.
      </p>
    </>
  );
}
