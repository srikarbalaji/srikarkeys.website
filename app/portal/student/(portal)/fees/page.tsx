import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStudentPortal } from "@/lib/auth";
import { one } from "@/lib/db";
import {
  DataTable,
  EmptyState,
  PageHeader,
  Panel,
  StatTile,
  type Column,
} from "@/components/portal/Primitives";
import { Badge } from "@/components/ui/Badge";
import { formatMoney, formatShortDate } from "@/lib/format";
import { feesForStudent, type FeeRow } from "@/lib/portal/student-data";

export const metadata: Metadata = {
  title: "Fees & payments · Student & Parent Portal",
  robots: { index: false, follow: false },
};

const statusTone = {
  paid: "leaf",
  partial: "sun",
  due: "peach",
  overdue: "orange",
  waived: "outline",
} as const;

export default async function FeesPage() {
  const { user, student } = await requireStudentPortal();

  // Students never see financial information: fee pages are parent-only.
  if (user.role !== "parent") notFound();

  const fees = feesForStudent(student.id);
  const plan = one<{
    label: string;
    amountPaise: number;
    instalments: number;
    billingDay: number;
    discountNote: string | null;
    courseTitle: string | null;
  }>(
    `SELECT p.label, p.amount_paise AS amountPaise, p.instalments,
            p.billing_day AS billingDay, p.discount_note AS discountNote,
            c.title AS courseTitle
       FROM fee_plans p
       LEFT JOIN courses c ON c.id = p.course_id
      WHERE p.student_id = ? AND p.active = 1
      ORDER BY p.created_at DESC
      LIMIT 1`,
    student.id,
  );

  const outstanding = fees.reduce(
    (sum, fee) => sum + Math.max(0, fee.amountPaise - fee.paidPaise),
    0,
  );
  const paidToDate = fees.reduce((sum, fee) => sum + fee.paidPaise, 0);
  const nextDue = fees
    .filter((fee) => fee.amountPaise > fee.paidPaise)
    .sort((a, b) => a.dueOn.localeCompare(b.dueOn))[0];

  const columns: Column<FeeRow>[] = [
    {
      key: "invoice",
      header: "Invoice",
      cell: (row) => (
        <span>
          <Link
            href={`/portal/student/invoices/${row.id}`}
            className="font-semibold text-ink underline decoration-line underline-offset-4 hover:decoration-brand"
          >
            {row.invoiceNo}
          </Link>
          <span className="block text-[0.75rem] text-ink-muted">{row.description}</span>
        </span>
      ),
    },
    {
      key: "due",
      header: "Due",
      cell: (row) => formatShortDate(row.dueOn),
    },
    {
      key: "amount",
      header: "Amount",
      align: "right",
      cell: (row) => (
        <span>
          <span className="block font-medium text-ink">{formatMoney(row.amountPaise)}</span>
          <span className="block text-[0.75rem] text-ink-muted">
            {row.paidPaise > 0 ? `${formatMoney(row.paidPaise)} received` : "Nothing received"}
          </span>
        </span>
      ),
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
      key: "open",
      header: "",
      align: "right",
      cell: (row) => (
        <Link
          href={`/portal/student/invoices/${row.id}`}
          className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
        >
          View
        </Link>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Student & Parent Portal"
        title="Fees & payments"
        description={`Invoices, payments and outstanding balances for ${student.fullName}.`}
        actions={
          <Link
            href="/portal/student/invoices"
            className="rounded-pill border border-line bg-white px-4 py-2 text-[0.875rem] font-semibold text-ink hover:border-brand"
          >
            Invoices & receipts
          </Link>
        }
      />

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Outstanding"
          value={formatMoney(outstanding)}
          hint={outstanding === 0 ? "Nothing due" : "Across all open invoices"}
          icon="fees"
          tone={outstanding > 0 ? "cream" : "white"}
        />
        <StatTile
          label="Next due"
          value={nextDue ? formatShortDate(nextDue.dueOn) : "—"}
          hint={nextDue ? `${nextDue.invoiceNo} · ${formatMoney(nextDue.amountPaise - nextDue.paidPaise)}` : "No open invoice"}
          icon="calendar"
        />
        <StatTile label="Paid to date" value={formatMoney(paidToDate)} icon="fees" />
        <StatTile
          label="Invoices"
          value={fees.length}
          hint={`${fees.filter((fee) => fee.status === "paid").length} paid in full`}
        />
      </div>

      <div className="mt-5 grid gap-5">
        <Panel
          title="Invoices"
          description="Each invoice can be viewed and printed or saved as a PDF."
        >
          <DataTable
            caption="Fee invoices"
            columns={columns}
            rows={fees}
            getRowKey={(row) => row.id}
            empty={
              <EmptyState
                icon="fees"
                title="No invoices yet"
                description="When the academy raises a fee invoice it appears here with its due date."
              />
            }
          />
        </Panel>

        <div className="grid gap-5 md:grid-cols-2">
          <Panel title="Fee plan">
            {plan ? (
              <dl className="space-y-3 px-5 py-5 text-[0.875rem]">
                <div>
                  <dt className="text-[0.75rem] uppercase tracking-wide text-ink-muted">
                    Plan
                  </dt>
                  <dd className="mt-0.5 font-medium text-ink">{plan.label}</dd>
                  {plan.courseTitle && (
                    <dd className="text-[0.8125rem] text-ink-muted">{plan.courseTitle}</dd>
                  )}
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-muted">Monthly amount</dt>
                  <dd className="font-medium text-ink">{formatMoney(plan.amountPaise)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-muted">Billing day</dt>
                  <dd className="font-medium text-ink">{plan.billingDay} of the month</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-muted">Instalments</dt>
                  <dd className="font-medium text-ink">{plan.instalments}</dd>
                </div>
                {plan.discountNote && (
                  <div className="rounded-xl bg-cream px-3 py-2 text-[0.8125rem] text-ink-muted">
                    {plan.discountNote}
                  </div>
                )}
              </dl>
            ) : (
              <p className="px-5 py-6 text-[0.875rem] leading-relaxed text-ink-muted">
                No active fee plan is recorded for {student.fullName}. Invoices
                still appear on the left as the academy raises them.
              </p>
            )}
          </Panel>

          <Panel title="How payments are recorded">
            <div className="space-y-2 px-5 py-5 text-[0.8125rem] leading-relaxed text-ink-muted">
              <p>
                Payments are recorded by the academy office against your invoice.
                A receipt is issued automatically for every recorded payment and
                appears under{" "}
                <Link
                  href="/portal/student/invoices"
                  className="font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4"
                >
                  Invoices &amp; receipts
                </Link>
                .
              </p>
              <p>
                Balance figures here are the academy&apos;s official record. If
                something looks wrong, contact the office before making a payment.
              </p>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
