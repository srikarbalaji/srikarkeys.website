import type { Metadata } from "next";
import Link from "next/link";
import { requireTeacherPortal } from "@/lib/auth";
import { Alert, PageHeader, Panel } from "@/components/portal/Primitives";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { buttonClass } from "@/components/ui/Button";
import { formatDateTime } from "@/lib/format";
import { accountProfile } from "@/lib/portal/student-data";

export const metadata: Metadata = {
  title: "Profile · Teacher Portal",
  robots: { index: false, follow: false },
};

export default async function TeacherProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string }>;
}) {
  const { user, teacher, students } = await requireTeacherPortal();
  const { saved } = await searchParams;
  const account = accountProfile(user.id);

  return (
    <>
      <PageHeader
        eyebrow="Account"
        title="Profile"
        description="Your teaching account and contact details. Your email address is set by the academy office."
        actions={<Badge tone="peach">Teacher</Badge>}
      />

      {saved === "1" && (
        <div className="mt-5">
          <Alert tone="success" title="Preferences saved">
            Your contact number and notification preferences have been updated.
          </Alert>
        </div>
      )}

      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <Panel title="Account" description="Used to sign in to the Teacher Portal.">
            <dl className="grid gap-x-6 gap-y-4 px-5 py-5 text-[0.875rem] sm:grid-cols-2">
              {[
                { label: "Name", value: account?.fullName ?? user.fullName },
                { label: "Email", value: account?.email ?? user.email },
                { label: "Title", value: teacher.title ?? "Teacher" },
                {
                  label: "Instruments",
                  value: teacher.instruments ?? "Not recorded",
                },
                {
                  label: "Last sign-in",
                  value: account?.lastLoginAt
                    ? formatDateTime(account.lastLoginAt)
                    : "—",
                },
                { label: "Students assigned", value: String(students.length) },
              ].map((row) => (
                <div key={row.label}>
                  <dt className="text-[0.75rem] uppercase tracking-wide text-ink-muted">
                    {row.label}
                  </dt>
                  <dd className="mt-0.5 font-medium text-ink">{row.value}</dd>
                </div>
              ))}
            </dl>
            <p className="border-t border-line px-5 py-3 text-[0.75rem] leading-relaxed text-ink-muted">
              Your login email and teaching title are maintained by the academy
              office. Only your contact number and notification preferences can be
              changed here.
            </p>
          </Panel>

          <Panel title="Teaching profile">
            <div className="px-5 py-5">
              {teacher.bio ? (
                <p className="whitespace-pre-line text-[0.875rem] leading-relaxed text-ink-muted">
                  {teacher.bio}
                </p>
              ) : (
                <p className="text-[0.875rem] text-ink-muted">
                  No public teaching biography is recorded. The academy office
                  maintains this for the website.
                </p>
              )}
            </div>
          </Panel>

          <Panel title="Your students">
            <ul className="divide-y divide-line">
              {students.length === 0 && (
                <li className="px-5 py-5 text-[0.875rem] text-ink-muted">
                  No students assigned yet.
                </li>
              )}
              {students.map((student) => (
                <li
                  key={student.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                >
                  <div>
                    <p className="text-[0.875rem] font-semibold text-ink">
                      {student.fullName}
                    </p>
                    <p className="text-[0.75rem] text-ink-muted">
                      {student.programme} · {student.level}
                    </p>
                  </div>
                  <Link
                    href={`/portal/teacher/students/${student.id}`}
                    className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
                  >
                    Open record
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        <div className="space-y-5">
          <Panel
            title="Contact & notifications"
            description="Only these details can be changed here."
          >
            <form
              action="/api/portal/profile"
              method="post"
              className="space-y-4 px-5 py-5"
            >
              <input type="hidden" name="return_to" value="/portal/teacher/profile" />
              <label className="block">
                <span className="text-[0.8125rem] font-semibold text-ink">
                  Contact number
                </span>
                <input
                  type="tel"
                  name="phone"
                  defaultValue={account?.phone ?? ""}
                  placeholder="+91 90000 00000"
                  className="mt-1.5 block w-full rounded-xl border border-line bg-white px-3 py-2 text-[0.875rem] text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                />
              </label>

              <fieldset className="space-y-2">
                <legend className="text-[0.8125rem] font-semibold text-ink">
                  Notify me about
                </legend>
                <label className="flex items-start gap-2.5 text-[0.8125rem] text-ink-muted">
                  <input
                    type="checkbox"
                    name="notification_email"
                    defaultChecked={account?.notificationEmail === 1}
                    className="mt-0.5 h-4 w-4 rounded border-line accent-brand"
                  />
                  <span>
                    <span className="font-medium text-ink">Email</span> — reviews,
                    schedules and academy notices.
                  </span>
                </label>
                <label className="flex items-start gap-2.5 text-[0.8125rem] text-ink-muted">
                  <input
                    type="checkbox"
                    name="notification_in_app"
                    defaultChecked={account?.notificationInApp === 1}
                    className="mt-0.5 h-4 w-4 rounded border-line accent-brand"
                  />
                  <span>
                    <span className="font-medium text-ink">In-portal alerts</span> —
                    shown in the Teacher Portal.
                  </span>
                </label>
              </fieldset>

              <button type="submit" className={buttonClass("primary", "md")}>
                Save changes
              </button>
            </form>
          </Panel>

          <Card className="p-5">
            <h2 className="type-h4">Password & security</h2>
            <p className="mt-2 text-[0.8125rem] leading-relaxed text-ink-muted">
              Change your password and review the academy&apos;s sign-in rules in
              Account &amp; Security.
            </p>
            <Link
              href="/portal/teacher/account-security"
              className={buttonClass("secondary", "sm", "mt-3")}
            >
              Open Account &amp; Security
            </Link>
          </Card>

          <Panel title="Privacy">
            <p className="px-5 py-5 text-[0.8125rem] leading-relaxed text-ink-muted">
              You can only open students assigned to you. Financial records are
              never available in the Teacher Portal, and student files are served
              through an authenticated route rather than a public link.
            </p>
          </Panel>
        </div>
      </div>
    </>
  );
}
