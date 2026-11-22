import type { Metadata } from "next";
import Link from "next/link";
import { PortalFrame } from "@/components/portal/PortalFrame";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { requireTeacherPortal, roleLabels } from "@/lib/auth";
import { formatDate, formatDateTime } from "@/lib/format";

export const metadata: Metadata = {
  title: "Teacher Portal · SriKeys Academy",
  robots: { index: false, follow: false },
};

export default async function TeacherPortalPage() {
  const { user, teacher, students } = await requireTeacherPortal();
  const firstName = user.fullName.split(" ")[0];

  return (
    <PortalFrame
      portalName="Teacher Portal"
      userName={user.fullName}
      userEmail={user.email}
      roleLabel={roleLabels[user.role]}
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="type-label text-brand-deep">Portal foundation</p>
          <h1 className="type-display-lg mt-2">Hello, {firstName}.</h1>
          <p className="type-body measure mt-3 text-ink-muted">
            Sign-in, sessions and teacher scoping are now live. Attendance
            marking, homework, lesson notes and progress updates are the next
            stage.
          </p>
        </div>
        <Badge tone="leaf">Session active</Badge>
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <Card className="p-6">
          <p className="type-label text-ink-muted">Assigned students</p>
          <p className="mt-2 font-display text-[2.25rem] font-semibold leading-none text-ink">
            {students.length}
          </p>
          <p className="type-caption mt-2">
            From the teacher–student assignments table.
          </p>
        </Card>
        <Card className="p-6">
          <p className="type-label text-ink-muted">Teaching role</p>
          <p className="mt-2 font-display text-[1.25rem] font-semibold text-ink">
            {teacher.title ?? "Teacher"}
          </p>
          <p className="type-caption mt-1.5">
            {teacher.instruments ?? "Instruments to be confirmed"}
          </p>
        </Card>
        <Card className="p-6">
          <p className="type-label text-ink-muted">Session expires</p>
          <p className="mt-2 text-[0.9375rem] font-medium text-ink">
            {formatDateTime(user.sessionExpiresAt)}
          </p>
          <p className="type-caption mt-1.5">Expired sessions are rejected.</p>
        </Card>
      </div>

      <Card className="mt-5 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line p-6">
          <h2 className="type-h3">Your assigned students</h2>
          <Badge tone="outline">Scoped by assignment</Badge>
        </div>

        {students.length === 0 ? (
          <p className="p-6 text-[0.9375rem] text-ink-muted">
            No students are assigned to your account yet. The academy
            administrator manages assignments.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] text-left">
              <caption className="sr-only">
                Students assigned to your teaching account
              </caption>
              <thead>
                <tr className="border-b border-line bg-cream/60 text-[0.75rem] uppercase tracking-wide text-ink-muted">
                  <th scope="col" className="px-6 py-3 font-semibold">Student</th>
                  <th scope="col" className="px-6 py-3 font-semibold">Programme</th>
                  <th scope="col" className="px-6 py-3 font-semibold">Level</th>
                  <th scope="col" className="px-6 py-3 font-semibold">Joined</th>
                  <th scope="col" className="px-6 py-3 font-semibold">
                    <span className="sr-only">Open</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {students.map((student) => (
                  <tr key={student.id}>
                    <th scope="row" className="px-6 py-4 text-[0.9375rem] font-semibold text-ink">
                      {student.fullName}
                    </th>
                    <td className="px-6 py-4 text-[0.875rem] text-ink-muted">
                      {student.programme}
                    </td>
                    <td className="px-6 py-4 text-[0.875rem] text-ink-muted">
                      {student.level}
                    </td>
                    <td className="px-6 py-4 text-[0.875rem] text-ink-muted">
                      {formatDate(student.joinedOn)}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link
                        href={`/portal/teacher/students/${student.id}`}
                        className="rounded text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 transition-colors hover:decoration-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep"
                      >
                        Open record
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card tone="leaf" className="mt-5 p-6">
        <h2 className="type-h3">What is already enforced</h2>
        <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {[
            "Your student list is filtered by your teacher ID, server-side.",
            "Opening another teacher's student returns “not found”.",
            "Signing out deletes the session on the server.",
            "Financial records are never exposed to teacher accounts.",
          ].map((item) => (
            <li
              key={item}
              className="flex gap-2.5 text-[0.875rem] leading-relaxed text-ink-muted"
            >
              <svg
                aria-hidden
                viewBox="0 0 20 20"
                className="mt-1 h-3.5 w-3.5 flex-none text-sage"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              >
                <path d="m4 10.5 4 4 8-9" />
              </svg>
              {item}
            </li>
          ))}
        </ul>
      </Card>
    </PortalFrame>
  );
}
