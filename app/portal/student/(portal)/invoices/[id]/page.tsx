import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStudentPortal } from "@/lib/auth";
import { PrintButton } from "@/components/portal/PrintButton";
import { FeeDocument } from "@/components/portal/FeeDocument";
import { Badge } from "@/components/ui/Badge";
import { formatMoney, formatShortDate } from "@/lib/format";
import {
  feeDetail,
  paymentsForFee,
  studentReference,
} from "@/lib/portal/student-data";

export const metadata: Metadata = {
  title: "Invoice · Student & Parent Portal",
  robots: { index: false, follow: false },
};

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { user, students } = await requireStudentPortal();
  if (user.role !== "parent") notFound();

  const { id } = await params;
  const match = students
    .map((child) => ({ child, fee: feeDetail(child.id, id) }))
    .find((entry) => entry.fee);
  if (!match?.fee) notFound();

  const { child, fee } = match;
  const payments = paymentsForFee(fee.id);
  const balance = Math.max(0, fee.amountPaise - fee.paidPaise);

  return (
    <>
      <div className="print:hidden">
        <div className="mb-4 flex flex-wrap items-center gap-2 text-[0.8125rem] text-ink-muted">
          <Link href="/portal/student/invoices" className="hover:text-ink">
            Invoices &amp; receipts
          </Link>
          <span aria-hidden>/</span>
          <span className="text-ink">{fee.invoiceNo}</span>
        </div>

        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="type-label text-brand-deep">Student &amp; Parent Portal</p>
            <h1 className="mt-1.5 font-display text-[1.75rem] font-semibold leading-[1.1] tracking-[-0.02em] text-ink">
              Invoice {fee.invoiceNo}
            </h1>
            <p className="mt-2 text-[0.875rem] text-ink-muted">
              {child.fullName} · due {formatShortDate(fee.dueOn)} ·{" "}
              {balance > 0 ? `${formatMoney(balance)} outstanding` : "paid in full"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={balance > 0 ? "peach" : "leaf"}>
              {balance > 0 ? fee.status : "paid"}
            </Badge>
            <PrintButton />
          </div>
        </div>
      </div>

      <FeeDocument
        mode="invoice"
        student={{
          fullName: child.fullName,
          reference: studentReference(child.id),
          programme: `${child.programme} · ${child.level}`,
        }}
        invoiceNo={fee.invoiceNo}
        description={fee.description}
        issuedOn={fee.createdAt ?? fee.dueOn}
        dueOn={fee.dueOn}
        currency={fee.currency}
        subtotalPaise={fee.subtotalPaise}
        discountPaise={fee.discountPaise}
        adjustmentPaise={fee.adjustmentPaise}
        amountPaise={fee.amountPaise}
        paidPaise={fee.paidPaise}
        notes={fee.notes}
      />

      <section className="print:hidden mx-auto mt-6 w-full max-w-[46rem]">
        <div className="overflow-hidden rounded-card border border-line bg-white">
          <div className="border-b border-line px-5 py-4">
            <h2 className="type-h4">Payments on this invoice</h2>
            <p className="mt-1 text-[0.8125rem] text-ink-muted">
              Recorded by the academy office. Each payment has its own receipt.
            </p>
          </div>
          {payments.length === 0 ? (
            <p className="px-5 py-6 text-[0.875rem] text-ink-muted">
              No payment has been recorded yet. Pay at the academy office and the
              receipt appears here immediately.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {payments.map((payment) => (
                <li
                  key={payment.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                >
                  <div>
                    <p className="text-[0.875rem] font-semibold text-ink">
                      {formatMoney(payment.amountPaise)} · {payment.method}
                    </p>
                    <p className="text-[0.75rem] text-ink-muted">
                      {formatShortDate(payment.paidOn)}
                      {payment.reference ? ` · ${payment.reference}` : ""}
                    </p>
                  </div>
                  {payment.receiptId && (
                    <Link
                      href={`/portal/student/receipts/${payment.receiptId}`}
                      className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
                    >
                      Receipt {payment.receiptNo}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
