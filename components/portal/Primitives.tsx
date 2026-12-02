import Link from "next/link";
import { cn } from "@/lib/cn";
import { Card } from "@/components/ui/Card";
import { NavIcon, type IconName } from "@/lib/portal/nav";

/**
 * Portal UI primitives.
 *
 * Small, composable pieces shared by every portal page so spacing, headings,
 * empty states and tables stay identical across the three portals.
 */

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="type-label text-brand-deep">{eyebrow}</p>}
        <h1 className="mt-1.5 font-display text-[1.75rem] font-semibold leading-[1.1] tracking-[-0.02em] text-ink md:text-[2rem]">
          {title}
        </h1>
        {description && (
          <p className="mt-2 max-w-[64ch] text-[0.9375rem] leading-relaxed text-ink-muted">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      )}
    </div>
  );
}

const statTones = {
  white: "white",
  cream: "cream",
  peach: "peach",
  leaf: "leaf",
} as const;

export function StatTile({
  label,
  value,
  hint,
  icon,
  tone = "white",
  href,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: IconName;
  tone?: keyof typeof statTones;
  href?: string;
}) {
  const body = (
    <Card
      tone={statTones[tone]}
      className={cn(
        "flex h-full flex-col justify-between gap-4 p-5 transition-colors",
        href && "hover:border-brand/40",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-[0.75rem] font-semibold uppercase tracking-[0.09em] text-ink-muted">
          {label}
        </p>
        {icon && (
          <span className="grid h-8 w-8 flex-none place-items-center rounded-full bg-brand/10 text-brand-deep">
            <NavIcon name={icon} className="h-4 w-4" />
          </span>
        )}
      </div>
      <div>
        <p className="font-display text-[1.75rem] font-semibold leading-none tracking-[-0.02em] text-ink">
          {value}
        </p>
        {hint && <p className="mt-2 text-[0.8125rem] leading-snug text-ink-muted">{hint}</p>}
      </div>
    </Card>
  );

  if (!href) return body;
  return (
    <Link
      href={href}
      className="block rounded-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep focus-visible:ring-offset-2 focus-visible:ring-offset-cream"
    >
      {body}
    </Link>
  );
}

export function EmptyState({
  title,
  description,
  icon = "music",
  action,
}: {
  title: string;
  description: string;
  icon?: IconName;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-card border border-dashed border-line bg-white/60 px-6 py-12 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-peach/60 text-brand-deep">
        <NavIcon name={icon} className="h-5 w-5" />
      </span>
      <h2 className="type-h4 mt-4">{title}</h2>
      <p className="mt-1.5 max-w-[46ch] text-[0.875rem] leading-relaxed text-ink-muted">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

const alertTones = {
  info: "border-line bg-cream text-ink",
  success: "border-sage/25 bg-leaf/60 text-sage",
  warning: "border-brand/25 bg-brand/10 text-brand-deep",
  error: "border-brand/40 bg-brand/12 text-brand-deep",
} as const;

export function Alert({
  tone = "info",
  title,
  children,
}: {
  tone?: keyof typeof alertTones;
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "rounded-xl border px-4 py-3 text-[0.875rem] leading-relaxed",
        alertTones[tone],
      )}
    >
      {title && <p className="font-semibold">{title}</p>}
      <div className={cn(title && "mt-1")}>{children}</div>
    </div>
  );
}

export type Column<T> = {
  key: string;
  header: string;
  cell: (row: T) => React.ReactNode;
  align?: "left" | "right";
  /** Hidden in the mobile card layout (still rendered on desktop). */
  secondary?: boolean;
};

export function DataTable<T>({
  columns,
  rows,
  getRowKey,
  caption,
  empty,
}: {
  columns: Column<T>[];
  rows: T[];
  getRowKey: (row: T) => string;
  caption: string;
  empty?: React.ReactNode;
}) {
  if (rows.length === 0) {
    return <div className="p-4">{empty ?? null}</div>;
  }

  const primary = columns.filter((column) => !column.secondary);
  const secondary = columns.filter((column) => column.secondary);

  return (
    <>
      {/* Mobile: one card per row, so nothing scrolls sideways. */}
      <ul className="divide-y divide-line md:hidden">
        {rows.map((row) => (
          <li key={getRowKey(row)} className="px-4 py-4">
            <dl className="space-y-2">
              {primary.map((column) => (
                <div key={column.key} className="flex items-baseline justify-between gap-4">
                  <dt className="text-[0.75rem] font-semibold uppercase tracking-wide text-ink-muted">
                    {column.header}
                  </dt>
                  <dd className="text-right text-[0.875rem] text-ink">{column.cell(row)}</dd>
                </div>
              ))}
              {secondary.map((column) => (
                <div key={column.key} className="flex items-baseline justify-between gap-4">
                  <dt className="text-[0.75rem] uppercase tracking-wide text-ink-muted/80">
                    {column.header}
                  </dt>
                  <dd className="text-right text-[0.8125rem] text-ink-muted">
                    {column.cell(row)}
                  </dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[42rem] text-left">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-line bg-cream/60 text-[0.6875rem] uppercase tracking-[0.09em] text-ink-muted">
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={cn(
                    "px-5 py-3 font-semibold",
                    column.align === "right" && "text-right",
                  )}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((row) => (
              <tr key={getRowKey(row)} className="transition-colors hover:bg-cream/50">
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={cn(
                      "px-5 py-3.5 text-[0.875rem] text-ink-muted",
                      column.align === "right" && "text-right",
                    )}
                  >
                    {column.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/** Card wrapper for a titled list or table with an optional header action. */
export function Panel({
  title,
  description,
  action,
  children,
  className,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn("overflow-hidden", className)}>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
        <div>
          <h2 className="type-h4">{title}</h2>
          {description && (
            <p className="mt-1 text-[0.8125rem] leading-relaxed text-ink-muted">
              {description}
            </p>
          )}
        </div>
        {action}
      </div>
      {children}
    </Card>
  );
}
