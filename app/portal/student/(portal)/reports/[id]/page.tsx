import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStudentPortal } from "@/lib/auth";
import { PrintButton } from "@/components/portal/PrintButton";
import { ReportCard } from "@/components/portal/ReportCard";
import { publishedReport, reportGrades, studentReference } from "@/lib/portal/student-data";

export const metadata: Metadata = {
  title: "Report card · Student & Parent Portal",
  robots: { index: false, follow: false },
};

export default async function ReportDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { students } = await requireStudentPortal();
  const { id } = await params;

  // Only published reports belonging to a linked child resolve; drafts from
  // this same database return 404 here.
  const match = students
    .map((child) => ({ child, report: publishedReport(child.id, id) }))
    .find((entry) => entry.report);
  if (!match?.report) notFound();

  const { child, report } = match;
  const grades = reportGrades(report.id);

  return (
    <>
      <div className="print:hidden">
        <div className="mb-4 flex flex-wrap items-center gap-2 text-[0.8125rem] text-ink-muted">
          <Link href="/portal/student/reports" className="hover:text-ink">
            Progress reports
          </Link>
          <span aria-hidden>/</span>
          <span className="text-ink">{report.periodLabel}</span>
        </div>

        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="type-label text-brand-deep">Student &amp; Parent Portal</p>
            <h1 className="mt-1.5 font-display text-[1.75rem] font-semibold leading-[1.1] tracking-[-0.02em] text-ink">
              {report.periodLabel}
            </h1>
            <p className="mt-2 text-[0.875rem] text-ink-muted">
              {child.fullName} · {report.teacherName} · published report card
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/portal/student/reports"
              className="rounded-pill border border-line bg-white px-4 py-2 text-[0.875rem] font-semibold text-ink hover:border-brand"
            >
              All reports
            </Link>
            <PrintButton />
          </div>
        </div>

        <p className="mb-5 max-w-[70ch] text-[0.8125rem] leading-relaxed text-ink-muted">
          This is the official report card for the period. Use print to save a
          copy as a PDF; only the document below is included.
        </p>
      </div>

      <ReportCard
        student={{
          fullName: child.fullName,
          reference: studentReference(child.id),
          programme: child.programme,
          level: child.level,
        }}
        report={report}
        grades={grades}
      />
    </>
  );
}
