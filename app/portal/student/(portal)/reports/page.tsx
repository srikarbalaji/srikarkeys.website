import type { Metadata } from "next";
import Link from "next/link";
import { requireStudentPortal } from "@/lib/auth";
import { EmptyState, PageHeader, Panel } from "@/components/portal/Primitives";
import { Badge } from "@/components/ui/Badge";
import { formatDate } from "@/lib/format";
import { publishedReports } from "@/lib/portal/student-data";

export const metadata: Metadata = {
  title: "Progress reports · Student & Parent Portal",
  robots: { index: false, follow: false },
};

export default async function ReportsPage() {
  const { user, student } = await requireStudentPortal();
  const reports = publishedReports(student.id);

  return (
    <>
      <PageHeader
        eyebrow="Student & Parent Portal"
        title="Progress reports"
        description={`Published report cards for ${student.fullName}. Drafts remain with the teacher until they are published.`}
      />

      <div className="mt-6">
        <Panel
          title="Report cards"
          description={`${reports.length} published report${reports.length === 1 ? "" : "s"}`}
        >
          {reports.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon="reports"
                title="No published reports yet"
                description="Your teacher publishes a report card at the end of each term. It will appear here, and you can print it or save it as a PDF."
              />
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {reports.map((report) => (
                <li
                  key={report.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[0.9375rem] font-semibold text-ink">
                        {report.periodLabel}
                      </p>
                      <Badge tone={report.kind === "quarterly" ? "sun" : "peach"}>
                        {report.kind === "quarterly" ? "Quarterly" : "Monthly"}
                      </Badge>
                    </div>
                    <p className="mt-1 text-[0.8125rem] text-ink-muted">
                      {report.teacherName} ·{" "}
                      {report.publishedAt
                        ? `Published ${formatDate(report.publishedAt)}`
                        : "Published"}
                    </p>
                  </div>
                  <Link
                    href={`/portal/student/reports/${report.id}`}
                    className="inline-flex flex-none rounded-pill bg-brand/10 px-3.5 py-1.5 text-[0.8125rem] font-semibold text-brand-deep hover:bg-brand/15"
                  >
                    View report card
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {user.role === "parent" && (
        <p className="mt-4 text-[0.8125rem] leading-relaxed text-ink-muted">
          Report cards can be printed or saved as a PDF from the report page.
          Category grades use the academy scale — Outstanding through Fair — with
          no percentages.
        </p>
      )}
    </>
  );
}
