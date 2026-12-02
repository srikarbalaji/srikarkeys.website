import { all, one } from "@/lib/db";

/**
 * Read-only access to the existing audit_log table.
 *
 * The viewer never writes, never derives a record and never returns a secret:
 * the detail column is short structured text written by the mutation that
 * produced the entry. Any token-shaped value is redacted anyway, so an older
 * row cannot leak an invitation or reset token through this screen.
 */

export type AuditRow = {
  id: string;
  action: string;
  entity: string;
  entityId: string;
  detail: string | null;
  createdAt: string;
  actorName: string;
  actorRole: string;
};

export type AuditFilters = {
  from?: string;
  to?: string;
  userId?: string;
  role?: string;
  action?: string;
  page?: number;
};

export const auditPageSize = 25;

const secretPattern =
  /(token|secret|password|passwd|hash|invite|invitation|reset|bearer|authorization|cookie)/i;

function redactDetail(detail: string | null): string | null {
  if (!detail) return null;
  const value = detail.slice(0, 240);
  if (secretPattern.test(value)) return "[redacted]";
  return value;
}

function buildWhere(filters: AuditFilters): { sql: string; params: (string | number)[] } {
  const params: (string | number)[] = [];
  let sql = " WHERE 1 = 1";

  // A date input can send a well-shaped but impossible date (e.g. 9999-99-99),
  // so the parsed value is checked before it is used. An invalid date is
  // treated as "no filter" instead of throwing inside the query.
  const from = filters.from ? new Date(`${filters.from}T00:00:00.000Z`) : null;
  if (filters.from && /^\d{4}-\d{2}-\d{2}$/.test(filters.from) && from && !Number.isNaN(from.getTime())) {
    sql += " AND a.created_at >= ?";
    params.push(from.toISOString());
  }
  const to = filters.to ? new Date(`${filters.to}T00:00:00.000Z`) : null;
  if (filters.to && /^\d{4}-\d{2}-\d{2}$/.test(filters.to) && to && !Number.isNaN(to.getTime())) {
    to.setUTCDate(to.getUTCDate() + 1);
    sql += " AND a.created_at < ?";
    params.push(to.toISOString());
  }
  if (filters.userId) {
    sql += " AND a.actor_user_id = ?";
    params.push(filters.userId);
  }
  if (filters.role && ["student", "parent", "teacher", "admin"].includes(filters.role)) {
    sql += " AND u.role = ?";
    params.push(filters.role);
  }
  if (filters.action) {
    sql += " AND a.action = ?";
    params.push(filters.action);
  }
  return { sql, params };
}

export function listAuditEvents(filters: AuditFilters): {
  rows: AuditRow[];
  total: number;
  page: number;
  pages: number;
} {
  const page = Math.max(1, Math.min(10000, Math.floor(filters.page ?? 1)));
  const where = buildWhere(filters);

  const total =
    one<{ n: number }>(
      `SELECT COUNT(*) AS n
         FROM audit_log a
         JOIN users u ON u.id = a.actor_user_id${where.sql}`,
      ...where.params,
    )?.n ?? 0;

  const pages = Math.max(1, Math.ceil(total / auditPageSize));
  const safePage = Math.min(page, pages);

  const rows = all<AuditRow>(
    `SELECT a.id, a.action, a.entity, a.entity_id AS entityId, a.detail,
            a.created_at AS createdAt, u.full_name AS actorName, u.role AS actorRole
       FROM audit_log a
       JOIN users u ON u.id = a.actor_user_id${where.sql}
      ORDER BY a.created_at DESC, a.rowid DESC
      LIMIT ? OFFSET ?`,
    ...where.params,
    auditPageSize,
    (safePage - 1) * auditPageSize,
  ).map((row) => ({ ...row, detail: redactDetail(row.detail) }));

  return { rows, total, page: safePage, pages };
}

export function auditActionOptions(): { action: string; count: number }[] {
  return all<{ action: string; count: number }>(
    `SELECT action, COUNT(*) AS count FROM audit_log GROUP BY action ORDER BY action`,
  );
}

export function auditUserOptions(): { id: string; fullName: string; role: string }[] {
  return all<{ id: string; fullName: string; role: string }>(
    `SELECT DISTINCT u.id, u.full_name AS fullName, u.role
       FROM audit_log a
       JOIN users u ON u.id = a.actor_user_id
      ORDER BY u.full_name`,
  );
}

export function auditSummary(): { total: number; today: number; admins: number } {
  const today = new Date().toISOString().slice(0, 10);
  return {
    total: one<{ n: number }>("SELECT COUNT(*) AS n FROM audit_log")?.n ?? 0,
    today:
      one<{ n: number }>(
        "SELECT COUNT(*) AS n FROM audit_log WHERE created_at >= ?",
        `${today}T00:00:00.000Z`,
      )?.n ?? 0,
    admins:
      one<{ n: number }>(
        `SELECT COUNT(DISTINCT a.actor_user_id) AS n
           FROM audit_log a JOIN users u ON u.id = a.actor_user_id
          WHERE u.role = 'admin'`,
      )?.n ?? 0,
  };
}
