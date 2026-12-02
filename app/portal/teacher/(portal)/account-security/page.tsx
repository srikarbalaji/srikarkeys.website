import type { Metadata } from "next";
import { requireTeacherPortal } from "@/lib/auth";
import { Alert, PageHeader, Panel } from "@/components/portal/Primitives";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Field, Input } from "@/components/ui/Field";
import { buttonClass } from "@/components/ui/Button";
import { formatDateTime } from "@/lib/format";
import { MIN_PASSWORD_LENGTH } from "@/lib/invitations/password";
import { teacherErrorMessage } from "@/lib/portal/teacher-messages";

export const metadata: Metadata = {
  title: "Account & Security · Teacher Portal",
  robots: { index: false, follow: false },
};

const passwordMessages: Record<string, string> = {
  current: "Your current password was not correct.",
  unchanged: "Choose a password that is different from your current one.",
  short: `Use at least ${MIN_PASSWORD_LENGTH} characters.`,
  long: "That password is too long.",
  mismatch: "The two passwords do not match.",
  empty: "Enter a new password.",
  email: "Do not use your email address as your password.",
  name: "Do not use your name as your password.",
};

export default async function TeacherAccountSecurityPage({
  searchParams,
}: {
  searchParams: Promise<{ password?: string; error?: string }>;
}) {
  const { user, students } = await requireTeacherPortal();
  const { password, error } = await searchParams;
  const message = error
    ? passwordMessages[error] ?? teacherErrorMessage(error)
    : undefined;

  return (
    <>
      <PageHeader
        eyebrow="Account"
        title="Account & security"
        description="Your teacher sign-in and the security rules applied to your portal access."
        actions={<Badge tone="sun">Teacher</Badge>}
      />

      {password === "1" && (
        <div className="mt-5">
          <Alert tone="success" title="Password changed">
            Every other session was signed out. Use the new password next time.
          </Alert>
        </div>
      )}
      {message && (
        <div className="mt-5">
          <Alert tone="error" title="Password not changed">
            {message}
          </Alert>
        </div>
      )}

      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <Panel
          title="Change your password"
          description="You will stay signed in on this device; all other sessions end."
        >
          <form
            action="/api/portal/password"
            method="post"
            className="space-y-4 px-5 py-5"
          >
            <input
              type="hidden"
              name="return_to"
              value="/portal/teacher/account-security"
            />
            <Field label="Current password" htmlFor="teacher-current" required>
              <Input
                id="teacher-current"
                name="current_password"
                type="password"
                autoComplete="current-password"
                required
              />
            </Field>
            <Field
              label="New password"
              htmlFor="teacher-new"
              hint={`At least ${MIN_PASSWORD_LENGTH} characters. A short phrase is ideal.`}
              required
            >
              <Input
                id="teacher-new"
                name="new_password"
                type="password"
                autoComplete="new-password"
                minLength={MIN_PASSWORD_LENGTH}
                required
              />
            </Field>
            <Field label="Confirm new password" htmlFor="teacher-confirm" required>
              <Input
                id="teacher-confirm"
                name="confirm"
                type="password"
                autoComplete="new-password"
                minLength={MIN_PASSWORD_LENGTH}
                required
              />
            </Field>
            <button type="submit" className={buttonClass("primary", "md")}>
              Change password
            </button>
          </form>
        </Panel>

        <div className="space-y-5">
          <Card className="p-5">
            <h2 className="type-h4">Your account</h2>
            <dl className="mt-4 divide-y divide-line text-[0.875rem]">
              {[
                { label: "Name", value: user.fullName },
                { label: "Email", value: user.email },
                { label: "Students assigned", value: String(students.length) },
                {
                  label: "Session expires",
                  value: formatDateTime(user.sessionExpiresAt),
                },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-baseline justify-between gap-4 py-2.5"
                >
                  <dt className="text-[0.8125rem] text-ink-muted">{row.label}</dt>
                  <dd className="max-w-[62%] break-words text-right font-medium text-ink">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </Card>

          <Panel title="Teacher access rules">
            <ul className="space-y-3 px-5 py-5 text-[0.8125rem] leading-relaxed text-ink-muted">
              <li>
                Every page and every action checks on the server that the student,
                class, submission or report belongs to you.
              </li>
              <li>
                Attendance is recorded once per class. Corrections keep your name
                and the time, and are written to the academy audit log.
              </li>
              <li>
                Internal observations are never shown to students or parents.
                Shared observations are family-visible feedback.
              </li>
              <li>
                Only the academy can publish progress reports. Teacher accounts
                can draft and submit for review.
              </li>
              <li>
                Passwords use scrypt with a random salt. Sessions are stored as
                hashes and cleared when an account is deactivated.
              </li>
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}
