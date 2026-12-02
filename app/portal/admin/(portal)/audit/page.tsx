import type { Metadata } from "next";
import Link from "next/link";
import { requireAdminPortal } from "@/lib/auth";
import {
  auditActionOptions,
  auditSummary,
  auditUserOptions,
  listAuditEvents,
  type AuditRow,
} from "@/lib/admin/audit";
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
import { formatDateTime } from "@/lib/format";

export const metadata: Metadata = {
  title: "Audit Log · Admin Portal",
  robots: { index: false, follow: false },
};

function buildQuery(
  filters: { from?: string; to?: string; user?: string; role?: string; action?: string },
  page: number,
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
  }
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/portal/admin/audit?${query}` : "/portal/admin/audit";
}

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<{
    from?: string;
    to?: string;
    user?: string;
    role?: string;
    action?: string;
    page?: string;
  }>;
}) {
  await requireAdminPortal();
  const { from, to, user, role, action, page } = await searchParams;

  const filters = {
    from: (from ?? "").trim(),
    to: (to ?? "").trim(),
    user: (user ?? "").trim(),
    role: (role ?? "").trim(),
    action: (action ?? "").trim(),
  };
  const currentPage = Math.max(1, Number.parseInt(page ?? "1", 10) || 1);

  const result = listAuditEvents({
    from: filters.from || undefined,
    to: filters.to || undefined,
    userId: filters.user || undefined,
    role: filters.role || undefined,
    action: filters.action || undefined,
    page: currentPage,
  });
  const summary = auditSummary();
  const actions = auditActionOptions();
  const users = auditUserOptions();
  const hasFilters = Boolean(filters.from || filters.to || filters.user || filters.role || filters.action);

  const columns: Column<AuditRow>[] = [
    {
      key: "when",
      header: "When",
      cell: (row) => (
        <span className="whitespace-nowrap text-[0.8125rem] text-ink">
          {formatDateTime(row.createdAt)}
        </span>
      ),
    },
    {
      key: "actor",
      header: "Who",
      cell: (row) => (
        <div>
          <p className="font-medium text-ink">{row.actorName}</p>
          <p className="text-[0.75rem] capitalize text-ink-muted">{row.actorRole}</p>
        </div>
      ),
    },
    {
      key: "action",
      header: "Action",
      cell: (row) => (
        <div>
          <Badge tone="outline">{row.action}</Badge>
          <p className="mt-1 text-[0.75rem] text-ink-muted">{row.entity}</p>
        </div>
      ),
    },
    {
      key: "entity",
      header: "Record",
      secondary: true,
      cell: (row) => (
        <span className="font-mono text-[0.7rem] text-ink-muted">{row.entityId.slice(0, 8)}…</span>
      ),
    },
    {
      key: "detail",
      header: "Detail",
      secondary: true,
      cell: (row) => row.detail ?? "—",
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Account"
        title="Audit log"
        description="A read-only record of administrative and teaching changes. Entries come from real actions only; nothing here is generated for display."
        actions={<Badge tone="leaf">Read-only</Badge>}
      />

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <StatTile label="Recorded events" value={summary.total} icon="shield" />
        <StatTile label="Today" value={summary.today} tone="peach" hint="Since midnight UTC" />
        <StatTile label="Admins recorded" value={summary.admins} tone="leaf" />
      </div>

      <form
        method="get"
        className="mt-5 grid gap-3 rounded-card border border-line bg-white p-4 sm:grid-cols-2 xl:grid-cols-6"
      >
        <label>
          <span className="text-[0.75rem] font-semibold uppercase tracking-[0.08em] text-ink-muted">From</span>
          <input
            type="date"
            name="from"
            defaultValue={filters.from}
            className="mt-1 block w-full rounded-xl border border-line bg-white px-3 py-2 text-[0.875rem] text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
        </label>
        <label>
          <span className="text-[0.75rem] font-semibold uppercase tracking-[0.08em] text-ink-muted">To</span>
          <input
            type="date"
            name="to"
            defaultValue={filters.to}
            className="mt-1 block w-full rounded-xl border border-line bg-white px-3 py-2 text-[0.875rem] text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
        </label>
        <label>
          <span className="text-[0.75rem] font-semibold uppercase tracking-[0.08em] text-ink-muted">User</span>
          <select
            name="user"
            defaultValue={filters.user}
            className="mt-1 block w-full rounded-xl border border-line bg-white px-3 py-2 text-[0.875rem] text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          >
            <option value="">Anyone</option>
            {users.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.fullName} · {entry.role}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="text-[0.75rem] font-semibold uppercase tracking-[0.08em] text-ink-muted">Role</span>
          <select
            name="role"
            defaultValue={filters.role}
            className="mt-1 block w-full rounded-xl border border-line bg-white px-3 py-2 text-[0.875rem] text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          >
            <option value="">Any role</option>
            <option value="admin">Administrator</option>
            <option value="teacher">Teacher</option>
            <option value="student">Student</option>
            <option value="parent">Parent</option>
          </select>
        </label>
        <label>
          <span className="text-[0.75rem] font-semibold uppercase tracking-[0.08em] text-ink-muted">Action</span>
          <select
            name="action"
            defaultValue={filters.action}
            className="mt-1 block w-full rounded-xl border border-line bg-white px-3 py-2 text-[0.875rem] text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          >
            <option value="">Any action</option>
            {actions.map((entry) => (
              <option key={entry.action} value={entry.action}>
                {entry.action} ({entry.count})
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-end gap-2">
          <button
            type="submit"
            className="rounded-pill bg-brand px-4 py-2 text-[0.875rem] font-semibold text-white hover:bg-brand-deep"
          >
            Apply
          </button>
          {hasFilters && (
            <Link
              href="/portal/admin/audit"
              className="rounded-pill border border-line px-4 py-2 text-[0.875rem] font-semibold text-ink hover:border-brand"
            >
              Clear
            </Link>
          )}
        </div>
      </form>

      {hasFilters && (
        <p className="mt-3 text-[0.8125rem] text-ink-muted">
          Showing {result.rows.length} of {result.total} matching event{result.total === 1 ? "" : "s"}.
        </p>
      )}

      <div className="mt-5">
        <Panel
          title="Events"
          description={`Page ${result.page} of ${result.pages} · newest first`}
        >
          <DataTable
            caption="Audit events"
            columns={columns}
            rows={result.rows}
            getRowKey={(row) => row.id}
            empty={
              <EmptyState
                icon="shield"
                title={hasFilters ? "No events match" : "No audit events yet"}
                description={
                  hasFilters
                    ? "Try a wider date range or clear the filters."
                    : "Administrative changes are recorded here as soon as they happen."
                }
                action={hasFilters ? <ButtonLink href="/portal/admin/audit" variant="secondary">Clear filters</ButtonLink> : undefined}
              />
            }
          />
        </Panel>

        {result.pages > 1 && (
          <nav aria-label="Audit pages" className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[0.8125rem] text-ink-muted">
              {result.total} event{result.total === 1 ? "" : "s"} · page {result.page} of {result.pages}
            </p>
            <div className="flex gap-2">
              {result.page > 1 && (
                <Link
                  href={buildQuery(filters, result.page - 1)}
                  className="rounded-pill border border-line bg-white px-4 py-2 text-[0.8125rem] font-semibold text-ink hover:border-brand"
                >
                  Previous
                </Link>
              )}
              {result.page < result.pages && (
                <Link
                  href={buildQuery(filters, result.page + 1)}
                  className="rounded-pill border border-line bg-white px-4 py-2 text-[0.8125rem] font-semibold text-ink hover:border-brand"
                >
                  Next
                </Link>
              )}
            </div>
          </nav>
        )}
      </div>

      <div className="mt-4">
        <Alert tone="info">
          Details are stored as short structured text. Password hashes, invitation and
          reset tokens, session cookies and personal contact details never appear here.
        </Alert>
      </div>
    </>
  );
}
