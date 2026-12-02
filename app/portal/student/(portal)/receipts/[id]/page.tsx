import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStudentPortal } from "@/lib/auth";
import { PrintButton } from "@/components/portal/PrintButton";
import { FeeDocument } from "@/components/portal/FeeDocument";
import { formatShortDate } from "@/lib/format";
import { receiptDetail, studentReference } from "@/lib/portal/student-data";

export const metadata: Metadata = {
  title: "Receipt · Student & Parent Portal",
  robots: { index: false, follow: false },
};

export default async function ReceiptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { user, students } = await requireStudentPortal();
  if (user.role !== "parent") notFound();

  const { id } = await params;
  const match = students
    .map((child) => ({ child, receipt: receiptDetail(child.id, id) }))
    .find((entry) => entry.receipt);
  if (!match?.receipt) notFound();

  const { child, receipt } = match;

  return (
    <>
      <div className="print:hidden">
        <div className="mb-4 flex flex-wrap items-center gap-2 text-[0.8125rem] text-ink-muted">
          <Link href="/portal/student/invoices" className="hover:text-ink">
            Invoices &amp; receipts
          </Link>
          <span aria-hidden>/</span>
          <span className="text-ink">{receipt.receiptNo}</span>
        </div>

        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="type-label text-brand-deep">Student &amp; Parent Portal</p>
            <h1 className="mt-1.5 font-display text-[1.75rem] font-semibold leading-[1.1] tracking-[-0.02em] text-ink">
              Receipt {receipt.receiptNo}
            </h1>
            <p className="mt-2 text-[0.875rem] text-ink-muted">
              {child.fullName} · {formatShortDate(receipt.issuedOn)} · against{" "}
              {receipt.invoiceNo}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/portal/student/invoices/${receipt.feeId}`}
              className="rounded-pill border border-line bg-white px-4 py-2 text-[0.875rem] font-semibold text-ink hover:border-brand"
            >
              View invoice
            </Link>
            <PrintButton />
          </div>
        </div>
      </div>

      <FeeDocument
        mode="receipt"
        student={{
          fullName: child.fullName,
          reference: studentReference(child.id),
          programme: `${child.programme} · ${child.level}`,
        }}
        invoiceNo={receipt.invoiceNo}
        receiptNo={receipt.receiptNo}
        description={receipt.description}
        issuedOn={receipt.issuedOn}
        amountPaise={receipt.amountPaise}
        paidPaise={receipt.amountPaise}
        method={receipt.method}
      />
    </>
  );
}
