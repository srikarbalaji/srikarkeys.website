import { LogoMark } from "@/components/site/Logo";
import { formatDate, formatMoney } from "@/lib/format";

/**
 * Branded invoice / receipt document.
 *
 * An invoice records what is owed; a receipt records money received. They are
 * deliberately separate: generating an invoice is never treated as payment.
 */
export function FeeDocument({
  mode,
  student,
  invoiceNo,
  receiptNo,
  description,
  issuedOn,
  dueOn,
  currency = "INR",
  subtotalPaise,
  discountPaise = 0,
  adjustmentPaise = 0,
  amountPaise,
  paidPaise,
  method,
  reference,
  notes,
}: {
  mode: "invoice" | "receipt";
  student: { fullName: string; reference: string; programme: string };
  invoiceNo: string;
  receiptNo?: string;
  description: string;
  issuedOn: string;
  dueOn?: string;
  currency?: string;
  subtotalPaise?: number;
  discountPaise?: number;
  adjustmentPaise?: number;
  amountPaise: number;
  paidPaise?: number;
  method?: string | null;
  reference?: string | null;
  notes?: string | null;
}) {
  const balance = Math.max(0, amountPaise - (paidPaise ?? 0));
  const documentNo = mode === "receipt" ? (receiptNo ?? "—") : invoiceNo;

  return (
    <article className="print-document mx-auto w-full max-w-[46rem] overflow-hidden rounded-card border border-line bg-white shadow-warm-sm">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-line bg-cream/70 px-6 py-5 sm:px-8">
        <div className="flex items-center gap-3">
          <LogoMark className="h-12 w-12 ring-1 ring-brand/25" />
          <div>
            <p className="font-display text-[1.25rem] font-semibold leading-none tracking-tight text-ink">
              SriKeys Academy
            </p>
            <p className="mt-1 text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-brand-deep">
              Piano · Keyboard · Music Theory
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-brand-deep">
            {mode === "receipt" ? "Payment receipt" : "Tax invoice"}
          </p>
          <p className="mt-1 font-display text-[1.125rem] font-semibold text-ink">
            {documentNo}
          </p>
          <p className="mt-0.5 text-[0.75rem] text-ink-muted">
            {mode === "receipt" ? "Received" : "Issued"} {formatDate(issuedOn)}
          </p>
        </div>
      </header>

      <section className="grid gap-x-8 gap-y-4 px-6 py-6 sm:grid-cols-2 sm:px-8">
        <div>
          <p className="text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
            Billed to
          </p>
          <p className="mt-1 text-[0.9375rem] font-semibold text-ink">
            {student.fullName}
          </p>
          <p className="text-[0.8125rem] text-ink-muted">{student.programme}</p>
          <p className="text-[0.75rem] text-ink-muted">
            Student ID {student.reference}
          </p>
        </div>
        <div className="sm:text-right">
          {mode === "invoice" ? (
            <>
              <p className="text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                Payment due
              </p>
              <p className="mt-1 text-[0.9375rem] font-medium text-ink">
                {dueOn ? formatDate(dueOn) : "On receipt"}
              </p>
            </>
          ) : (
            <>
              <p className="text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                Against invoice
              </p>
              <p className="mt-1 text-[0.9375rem] font-medium text-ink">{invoiceNo}</p>
            </>
          )}
        </div>
      </section>

      <section className="px-6 sm:px-8">
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">Charges for this period</caption>
          <thead>
            <tr className="border-y border-line bg-cream/60 text-[0.625rem] uppercase tracking-[0.1em] text-ink-muted">
              <th scope="col" className="py-2.5 pl-3 pr-2 font-semibold">
                Description
              </th>
              <th scope="col" className="py-2.5 pl-2 pr-3 text-right font-semibold">
                Amount
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            <tr>
              <td className="py-3 pl-3 pr-2 text-[0.875rem] text-ink">{description}</td>
              <td className="py-3 pl-2 pr-3 text-right text-[0.875rem] text-ink">
                {formatMoney(subtotalPaise ?? amountPaise)}
              </td>
            </tr>
            {discountPaise > 0 && (
              <tr>
                <td className="py-3 pl-3 pr-2 text-[0.875rem] text-ink-muted">
                  Discount
                </td>
                <td className="py-3 pl-2 pr-3 text-right text-[0.875rem] text-ink-muted">
                  −{formatMoney(discountPaise)}
                </td>
              </tr>
            )}
            {adjustmentPaise !== 0 && (
              <tr>
                <td className="py-3 pl-3 pr-2 text-[0.875rem] text-ink-muted">
                  Adjustment
                </td>
                <td className="py-3 pl-2 pr-3 text-right text-[0.875rem] text-ink-muted">
                  {adjustmentPaise > 0 ? "+" : "−"}
                  {formatMoney(Math.abs(adjustmentPaise))}
                </td>
              </tr>
            )}
          </tbody>
        </table>

        <dl className="ml-auto mt-3 w-full max-w-[20rem] space-y-1.5 border-t border-line pt-3 text-[0.875rem]">
          <div className="flex justify-between gap-4">
            <dt className="text-ink-muted">Total</dt>
            <dd className="font-semibold text-ink">{formatMoney(amountPaise)}</dd>
          </div>
          {mode === "invoice" && (
            <>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Received</dt>
                <dd className="text-ink">{formatMoney(paidPaise ?? 0)}</dd>
              </div>
              <div className="flex justify-between gap-4 border-t border-line pt-1.5">
                <dt className="font-semibold text-ink">
                  {balance > 0 ? "Balance due" : "Paid in full"}
                </dt>
                <dd className="font-semibold text-ink">{formatMoney(balance)}</dd>
              </div>
            </>
          )}
          {mode === "receipt" && (
            <div className="flex justify-between gap-4 border-t border-line pt-1.5">
              <dt className="font-semibold text-ink">Amount received</dt>
              <dd className="font-semibold text-ink">{formatMoney(paidPaise ?? amountPaise)}</dd>
            </div>
          )}
        </dl>
      </section>

      <section className="mt-5 grid gap-4 px-6 pb-6 text-[0.8125rem] sm:grid-cols-2 sm:px-8">
        <div className="space-y-1 text-ink-muted">
          {method && (
            <p>
              <span className="font-semibold text-ink">Method: </span>
              {method}
            </p>
          )}
          {reference && (
            <p>
              <span className="font-semibold text-ink">Reference: </span>
              {reference}
            </p>
          )}
          {notes && <p className="leading-relaxed">{notes}</p>}
        </div>
        <p className="text-[0.6875rem] leading-relaxed text-ink-muted sm:text-right">
          All amounts in {currency}. This document is issued by SriKeys Academy
          and is valid without a signature.
        </p>
      </section>
    </article>
  );
}
