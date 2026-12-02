import type { Metadata } from "next";
import Link from "next/link";
import { requireTeacherPortal } from "@/lib/auth";
import { Alert, PageHeader } from "@/components/portal/Primitives";
import { TeacherReportForm } from "@/components/portal/TeacherReportForm";
import { teacherErrorMessage } from "@/lib/portal/teacher-messages";

export const metadata: Metadata = {
  title: "New report draft · Teacher Portal",
  robots: { index: false, follow: false },
};

export default async function NewReportPage({
  searchParams,
}: {
  searchParams: Promise<{ student?: string; error?: string }>;
}) {
  const { students } = await requireTeacherPortal();
  const { student, error } = await searchParams;
  const preselected = students.find((entry) => entry.id === student)?.id ?? "";

  return (
    <>
      <Link
        href="/portal/teacher/reports"
        className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
      >
        ← Progress reports
      </Link>

      <div className="mt-4">
        <PageHeader
          eyebrow="Assessment"
          title="New report draft"
          description="Assess the seven categories with the six academy grades, add your written feedback and save. Submit it when it is ready for review."
        />
      </div>

      {error && (
        <div className="mt-5">
          <Alert tone="error" title="Draft not saved">
            {teacherErrorMessage(error)}
          </Alert>
        </div>
      )}

      {students.length === 0 ? (
        <div className="mt-6">
          <Alert tone="warning" title="No students assigned">
            A report can only be written for a student assigned to you. Contact
            the academy office.
          </Alert>
        </div>
      ) : (
        <div className="mt-6">
          <TeacherReportForm
            action="/api/portal/teacher/reports"
            returnTo="/portal/teacher/reports/new"
            students={students}
            defaultStudentId={preselected}
          />
        </div>
      )}
    </>
  );
}
