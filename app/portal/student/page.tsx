import type { Metadata } from "next";
import { PortalFrame } from "@/components/portal/PortalFrame";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Select } from "@/components/ui/Field";
import { buttonClass } from "@/components/ui/Button";
import { requireStudentPortal, roleLabels } from "@/lib/auth";
import { formatDate, formatDateTime } from "@/lib/format";

export const metadata: Metadata = {
  title: "Student & Parent Portal · SriKeys Academy",
  robots: { index: false, follow: false },
};

export default async function StudentPortalPage() {
  const { user, students, student } = await requireStudentPortal();
  const firstName = user.fullName.split(" ")[0];
  const isParent = user.role === "parent";

  return (
    <PortalFrame
      portalName="Student & Parent Portal"
      userName={user.fullName}
      userEmail={user.email}
      roleLabel={roleLabels[user.role]}
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="type-label text-brand-deep">Portal foundation</p>
          <h1 className="type-display-lg mt-2">Hello, {firstName}.</h1>
          <p className="type-body measure mt-3 text-ink-muted">
            Sign-in, sessions and record-level permissions are now live. The
            full timetable, attendance, homework, progress, fees and resource
            sections are the next stage.
          </p>
        </div>
        <Badge tone="leaf">Session active</Badge>
      </div>

      <div className="mt-8 grid gap-5 lg:grid-cols-[1.35fr_0.65fr]">
        <Card className="p-6 md:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="type-h3">Student record</h2>
            <Badge tone="outline">{isParent ? "Linked child" : "Your record"}</Badge>
          </div>

          <dl className="mt-5 divide-y divide-line">
            {[
              { label: "Student", value: student.fullName },
              { label: "Programme", value: student.programme },
              { label: "Level", value: student.level },
              { label: "Joined", value: formatDate(student.joinedOn) },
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

          {isParent && (
            <p className="type-caption mt-4">
              You are viewing this record as a parent or guardian. Academic and
              financial information is read-only here; attendance and payment
              records can only be changed by the academy.
            </p>
          )}
        </Card>

        <Card className="p-6">
          <h2 className="type-h3">Your session</h2>
          <dl className="mt-4 space-y-3 text-[0.875rem]">
            <div>
              <dt className="text-ink-muted">Signed in as</dt>
              <dd className="mt-0.5 font-medium text-ink">{user.email}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">Role</dt>
              <dd className="mt-0.5 font-medium text-ink">{roleLabels[user.role]}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">Session expires</dt>
              <dd className="mt-0.5 font-medium text-ink">
                {formatDateTime(user.sessionExpiresAt)}
              </dd>
            </div>
          </dl>
          <p className="type-caption mt-4">
            The session token is stored in an HttpOnly cookie. Signing out
            deletes it on the server as well as in the browser.
          </p>
        </Card>
      </div>

      {students.length > 1 && (
        <Card className="mt-5 p-6">
          <h2 className="type-h3">Students linked to your account</h2>
          <p className="type-caption mt-1.5">
            Parents and guardians can switch between their children. Access is
            checked against the parent–student links in the database.
          </p>
          <form
            action="/api/auth/select-student"
            method="post"
            className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end"
          >
            <input type="hidden" name="return_to" value="/portal/student" />
            <label htmlFor="student-switch" className="flex-1">
              <span className="text-[0.8125rem] font-semibold text-ink">
                Viewing student
              </span>
              <Select
                id="student-switch"
                name="student_id"
                defaultValue={student.id}
                className="mt-1.5"
              >
                {students.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.fullName} · {item.level}
                  </option>
                ))}
              </Select>
            </label>
            <button
              type="submit"
              className={buttonClass("secondary", "md", "sm:w-auto")}
            >
              Switch student
            </button>
          </form>
        </Card>
      )}

      <Card tone="leaf" className="mt-5 p-6">
        <h2 className="type-h3">What is already enforced</h2>
        <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {[
            "Every portal page checks the session on the server before rendering.",
            isParent
              ? "Your account loads only the children linked to you."
              : "Your account loads only your own student record.",
            "Signing out invalidates the session in the database immediately.",
            "Attendance and payment records cannot be edited from this portal.",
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
