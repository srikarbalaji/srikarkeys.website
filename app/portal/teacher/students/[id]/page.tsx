import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PortalFrame } from "@/components/portal/PortalFrame";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { requireTeacherPortal, roleLabels } from "@/lib/auth";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Student record · Teacher Portal",
  robots: { index: false, follow: false },
};

export default async function TeacherStudentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { user, students } = await requireTeacherPortal();

  // Server-side scoping: the student must be in this teacher's assigned list.
  // Anything else is a 404, so record IDs cannot be probed.
  const student = students.find((item) => item.id === id);
  if (!student) notFound();

  return (
    <PortalFrame
      portalName="Teacher Portal"
      userName={user.fullName}
      userEmail={user.email}
      roleLabel={roleLabels[user.role]}
    >
      <Link
        href="/portal/teacher"
        className="rounded text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 transition-colors hover:decoration-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep"
      >
        ← Back to assigned students
      </Link>

      <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="type-label text-brand-deep">Assigned student</p>
          <h1 className="type-display-lg mt-2">{student.fullName}</h1>
          <p className="type-body mt-2 text-ink-muted">
            {student.programme} · {student.level}
          </p>
        </div>
        <Badge tone="leaf">Visible because assigned to you</Badge>
      </div>

      <div className="mt-8 grid gap-5 lg:grid-cols-[1.3fr_0.7fr]">
        <Card className="p-6 md:p-7">
          <h2 className="type-h3">Student profile</h2>
          <dl className="mt-5 divide-y divide-line">
            {[
              { label: "Student", value: student.fullName },
              { label: "Programme", value: student.programme },
              { label: "Level", value: student.level },
              { label: "Joined", value: formatDate(student.joinedOn) },
              {
                label: "Date of birth",
                value: student.dateOfBirth
                  ? formatDate(student.dateOfBirth)
                  : "To be confirmed",
              },
              {
                label: "Guardian",
                value: student.guardianName ?? "To be confirmed",
              },
              { label: "Student sign-in", value: student.loginEmail },
            ].map((row) => (
              <div
                key={row.label}
                className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
              >
                <dt className="text-[0.8125rem] font-semibold text-ink">
                  {row.label}
                </dt>
                <dd className="text-[0.9375rem] text-ink-muted sm:text-right">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
          <p className="type-caption mt-4">
            Financial records are not available to teacher accounts.
          </p>
        </Card>

        <Card tone="leaf" className="p-6">
          <h2 className="type-h3">Coming next</h2>
          <p className="type-caption mt-2">
            This record will link to the attendance register, homework,
            lesson notes and progress updates for this student.
          </p>
          <ul className="mt-4 space-y-2 text-[0.875rem] text-ink-muted">
            <li>Attendance for past sessions</li>
            <li>Homework assigned and completion</li>
            <li>Lesson notes and feedback</li>
            <li>Monthly and quarterly progress</li>
          </ul>
        </Card>
      </div>
    </PortalFrame>
  );
}
