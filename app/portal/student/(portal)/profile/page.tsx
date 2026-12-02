import type { Metadata } from "next";
import { requireStudentPortal } from "@/lib/auth";
import { Alert, PageHeader, Panel } from "@/components/portal/Primitives";
import { Badge } from "@/components/ui/Badge";
import { buttonClass } from "@/components/ui/Button";
import { formatDate, formatDateTime, formatShortDate } from "@/lib/format";
import { accountProfile, studentProfile, studentReference } from "@/lib/portal/student-data";

export const metadata: Metadata = {
  title: "Profile · Student & Parent Portal",
  robots: { index: false, follow: false },
};

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; password?: string; error?: string }>;
}) {
  const { user, students, student } = await requireStudentPortal();
  const { saved, password, error } = await searchParams;
  const account = accountProfile(user.id);
  const child = studentProfile(student.id);
  const passwordMessages: Record<string, string> = {
    current: "Your current password was not correct.",
    unchanged: "Choose a password that is different from your current one.",
    short: "Use at least 12 characters.",
    long: "That password is too long.",
    mismatch: "The two passwords do not match.",
    empty: "Enter a new password.",
    email: "Do not use your email address as your password.",
    name: "Do not use your name as your password.",
  };
  const passwordMessage = error ? passwordMessages[error] ?? "That password could not be changed." : undefined;

  const details = child
    ? [
        { label: "Student", value: child.fullName },
        { label: "Student ID", value: studentReference(child.id) },
        { label: "Programme", value: child.programme },
        { label: "Level", value: child.level },
        {
          label: "Date of birth",
          value: child.dateOfBirth ? formatDate(child.dateOfBirth) : "—",
        },
        { label: "Joined", value: formatDate(child.joinedOn) },
        { label: "Guardian", value: child.guardianName ?? "—" },
        { label: "Contact email", value: child.contactEmail ?? "—" },
        { label: "Phone on record", value: account?.phone ?? "—" },
        { label: "Emergency contact", value: child.emergencyContact ?? "—" },
        { label: "Address", value: child.address ?? "—" },
        { label: "Time zone", value: child.timezone },
      ]
    : [];

  return (
    <>
      <PageHeader
        eyebrow="Student & Parent Portal"
        title="Profile"
        description="Your account details and the student record held by the academy. Contact details are maintained by the office."
      />

      {saved === "1" && (
        <div className="mt-5">
          <Alert tone="success" title="Preferences saved">
            Your contact number and notification preferences have been updated.
          </Alert>
        </div>
      )}

      {password === "1" && (
        <div className="mt-5">
          <Alert tone="success" title="Password changed">
            Every other session was signed out. Use your new password next time.
          </Alert>
        </div>
      )}

      {passwordMessage && (
        <div className="mt-5">
          <Alert tone="error" title="Password not changed">
            {passwordMessage}
          </Alert>
        </div>
      )}

      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <Panel
            title="Account"
            description="Used to sign in to this portal."
          >
            <dl className="grid gap-x-6 gap-y-4 px-5 py-5 text-[0.875rem] sm:grid-cols-2">
              <div>
                <dt className="text-[0.75rem] uppercase tracking-wide text-ink-muted">
                  Name
                </dt>
                <dd className="mt-0.5 font-medium text-ink">{account?.fullName}</dd>
              </div>
              <div>
                <dt className="text-[0.75rem] uppercase tracking-wide text-ink-muted">
                  Email
                </dt>
                <dd className="mt-0.5 font-medium text-ink">{account?.email}</dd>
              </div>
              <div>
                <dt className="text-[0.75rem] uppercase tracking-wide text-ink-muted">
                  Role
                </dt>
                <dd className="mt-0.5">
                  <Badge tone="peach">
                    {user.role === "parent" ? "Parent / guardian" : "Student"}
                  </Badge>
                </dd>
              </div>
              <div>
                <dt className="text-[0.75rem] uppercase tracking-wide text-ink-muted">
                  Last sign-in
                </dt>
                <dd className="mt-0.5 font-medium text-ink">
                  {account?.lastLoginAt ? formatDateTime(account.lastLoginAt) : "—"}
                </dd>
              </div>
            </dl>
            <p className="border-t border-line px-5 py-3 text-[0.75rem] leading-relaxed text-ink-muted">
              Your email address is fixed by the academy office. Your password
              can be changed below at any time.
            </p>
          </Panel>

          <Panel title="Student record" description="Maintained by SriKeys Academy.">
            <dl className="grid gap-x-6 gap-y-4 px-5 py-5 text-[0.875rem] sm:grid-cols-2">
              {details.map((row) => (
                <div key={row.label}>
                  <dt className="text-[0.75rem] uppercase tracking-wide text-ink-muted">
                    {row.label}
                  </dt>
                  <dd className="mt-0.5 font-medium text-ink">{row.value}</dd>
                </div>
              ))}
            </dl>
            <p className="border-t border-line px-5 py-3 text-[0.75rem] leading-relaxed text-ink-muted">
              To correct any detail on the student record, contact the academy
              office. Portal users cannot edit academic records.
            </p>
          </Panel>
        </div>

        <div className="space-y-5">
          <Panel
            title="Contact & notifications"
            description="Only these details can be changed from the portal."
          >
            <form action="/api/portal/profile" method="post" className="space-y-4 px-5 py-5">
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
                    className="mt-0.5 h-4 w-4 rounded border-line text-brand accent-brand"
                  />
                  <span>
                    <span className="font-medium text-ink">Email</span> — homework,
                    reports and fee reminders.
                  </span>
                </label>
                <label className="flex items-start gap-2.5 text-[0.8125rem] text-ink-muted">
                  <input
                    type="checkbox"
                    name="notification_in_app"
                    defaultChecked={account?.notificationInApp === 1}
                    className="mt-0.5 h-4 w-4 rounded border-line text-brand accent-brand"
                  />
                  <span>
                    <span className="font-medium text-ink">In-portal alerts</span> —
                    shown on your dashboard.
                  </span>
                </label>
              </fieldset>

              <button type="submit" className={buttonClass("primary", "md")}>
                Save changes
              </button>
            </form>
          </Panel>

          {user.role === "parent" && (
            <Panel
              title="Children"
              description="Switch the child whose records you are viewing."
            >
              <ul className="divide-y divide-line">
                {students.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                  >
                    <div>
                      <p className="text-[0.875rem] font-semibold text-ink">
                        {entry.fullName}
                      </p>
                      <p className="text-[0.75rem] text-ink-muted">
                        {entry.programme} · {entry.level}
                      </p>
                    </div>
                    {entry.id === student.id ? (
                      <Badge tone="leaf">Viewing</Badge>
                    ) : (
                      <form action="/api/auth/select-student" method="post">
                        <input type="hidden" name="student_id" value={entry.id} />
                        <input type="hidden" name="return_to" value="/portal/student/profile" />
                        <button type="submit" className={buttonClass("secondary", "sm")}>
                          Switch
                        </button>
                      </form>
                    )}
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          <Panel
            title="Password"
            description="Changing it signs out every other device."
          >
            <form
              action="/api/portal/password"
              method="post"
              className="space-y-3 px-5 py-5"
            >
              <input type="hidden" name="return_to" value="/portal/student/profile" />
              <label className="block">
                <span className="text-[0.8125rem] font-semibold text-ink">
                  Current password
                </span>
                <input
                  type="password"
                  name="current_password"
                  autoComplete="current-password"
                  required
                  className="mt-1.5 block w-full rounded-xl border border-line bg-white px-3 py-2 text-[0.875rem] text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                />
              </label>
              <label className="block">
                <span className="text-[0.8125rem] font-semibold text-ink">
                  New password
                </span>
                <input
                  type="password"
                  name="new_password"
                  autoComplete="new-password"
                  minLength={12}
                  required
                  className="mt-1.5 block w-full rounded-xl border border-line bg-white px-3 py-2 text-[0.875rem] text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                />
              </label>
              <label className="block">
                <span className="text-[0.8125rem] font-semibold text-ink">
                  Confirm new password
                </span>
                <input
                  type="password"
                  name="confirm"
                  autoComplete="new-password"
                  minLength={12}
                  required
                  className="mt-1.5 block w-full rounded-xl border border-line bg-white px-3 py-2 text-[0.875rem] text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                />
              </label>
              <p className="text-[0.75rem] leading-relaxed text-ink-muted">
                At least 12 characters. A short phrase is easier to remember than
                a single word.
              </p>
              <button type="submit" className={buttonClass("secondary", "md")}>
                Change password
              </button>
            </form>
          </Panel>

          <Panel title="Privacy">
            <div className="space-y-2 px-5 py-5 text-[0.8125rem] leading-relaxed text-ink-muted">
              <p>
                Your report cards, homework and class records are visible only to
                you, your linked guardian and your teachers. Files are served
                through an authenticated route, never from a public link.
              </p>
              <p>Portal access was last used {formatShortDate(new Date().toISOString())}.</p>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
