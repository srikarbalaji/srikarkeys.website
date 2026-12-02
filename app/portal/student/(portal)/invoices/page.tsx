import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStudentPortal } from "@/lib/auth";
import { EmptyState, PageHeader, Panel } from "@/components/portal/Primitives";
import { Badge } from "@/components/ui/Badge";
import { formatMoney, formatShortDate } from "@/lib/format";
import { feesForStudent, receiptsForStudent } from "@/lib/portal/student-data";

export const metadata: Metadata = {
  title: "Invoices & receipts · Student & Parent Portal",
  robots: { index: false, follow: false },
};

export default async function InvoicesPage() {
  const { user, student } = await requireStudentPortal();
  if (user.role !== "parent") notFound();

  const invoices = feesForStudent(student.id);
  const receipts = receiptsForStudent(student.id);

  return (
    <>
      <PageHeader
        eyebrow="Student & Parent Portal"
        title="Invoices & receipts"
        description={`Printable documents for ${student.fullName}. Open a document, then print or save it as a PDF.`}
        actions={
          <Link
            href="/portal/student/fees"
            className="rounded-pill border border-line bg-white px-4 py-2 text-[0.875rem] font-semibold text-ink hover:border-brand"
          >
            Fees overview
          </Link>
        }
      />

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <Panel title="Invoices" description={`${invoices.length} document${invoices.length === 1 ? "" : "s"}`}>
          {invoices.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon="fees"
                title="No invoices"
                description="Fee invoices raised by the academy appear here."
              />
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {invoices.map((invoice) => (
                <li
                  key={invoice.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
                >
                  <div>
                    <p className="text-[0.875rem] font-semibold text-ink">
                      {invoice.invoiceNo}
                    </p>
                    <p className="text-[0.75rem] text-ink-muted">
                      {invoice.description} · due {formatShortDate(invoice.dueOn)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[0.875rem] font-medium text-ink">
                      {formatMoney(invoice.amountPaise)}
                    </span>
                    <Badge tone={invoice.status === "paid" ? "leaf" : "peach"}>
                      {invoice.status}
                    </Badge>
                    <Link
                      href={`/portal/student/invoices/${invoice.id}`}
                      className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
                    >
                      View
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Receipts" description={`${receipts.length} document${receipts.length === 1 ? "" : "s"}`}>
          {receipts.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon="fees"
                title="No receipts yet"
                description="A receipt is issued automatically for each recorded payment."
              />
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {receipts.map((receipt) => (
                <li
                  key={receipt.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
                >
                  <div>
                    <p className="text-[0.875rem] font-semibold text-ink">
                      {receipt.receiptNo}
                    </p>
                    <p className="text-[0.75rem] text-ink-muted">
                      {receipt.invoiceNo} · {formatShortDate(receipt.issuedOn)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[0.875rem] font-medium text-ink">
                      {formatMoney(receipt.amountPaise)}
                    </span>
                    <Link
                      href={`/portal/student/receipts/${receipt.id}`}
                      className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
                    >
                      View
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
