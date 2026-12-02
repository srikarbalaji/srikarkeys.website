import type { Metadata } from "next";
import Link from "next/link";
import { requireAdminPortal } from "@/lib/auth";
import { adminErrorMessage } from "@/lib/admin/messages";
import { Alert, PageHeader, Panel } from "@/components/portal/Primitives";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Field, Input } from "@/components/ui/Field";
import { buttonClass } from "@/components/ui/Button";
import { MIN_PASSWORD_LENGTH } from "@/lib/invitations/password";
import { passwordErrorMessages } from "@/lib/portal/password-messages";
import { formatDateTime } from "@/lib/format";

export const metadata: Metadata = {
  title: "Account & Security · Admin Portal",
  robots: { index: false, follow: false },
};

const passwordMessages: Record<string, string> = {
  ...passwordErrorMessages,
  short: `Use at least ${MIN_PASSWORD_LENGTH} characters.`,
};

export default async function AdminAccountSecurityPage({
  searchParams,
}: {
  searchParams: Promise<{ password?: string; error?: string }>;
}) {
  const { user } = await requireAdminPortal();
  const { password, error } = await searchParams;
  const message = error
    ? passwordMessages[error] ?? adminErrorMessage(error)
    : undefined;

  return (
    <>
      <PageHeader
        eyebrow="Account"
        title="Account & security"
        description="Your administrator sign-in and the security rules applied to academy accounts."
        actions={<Badge tone="sun">Administrator</Badge>}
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
              value="/portal/admin/account-security"
            />
            <Field label="Current password" htmlFor="admin-current" required>
              <Input
                id="admin-current"
                name="current_password"
                type="password"
                autoComplete="current-password"
                required
              />
            </Field>
            <Field
              label="New password"
              htmlFor="admin-new"
              hint={`At least ${MIN_PASSWORD_LENGTH} characters. A short phrase is ideal.`}
              required
            >
              <Input
                id="admin-new"
                name="new_password"
                type="password"
                autoComplete="new-password"
                minLength={MIN_PASSWORD_LENGTH}
                required
              />
            </Field>
            <Field label="Confirm new password" htmlFor="admin-confirm" required>
              <Input
                id="admin-confirm"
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

          <Panel title="Academy security">
            <ul className="space-y-3 px-5 py-5 text-[0.8125rem] leading-relaxed text-ink-muted">
              <li>Passwords use scrypt with a random salt; no plain text is stored.</li>
              <li>Invitation and reset links are single use and stored only as hashes.</li>
              <li>Deactivating an account clears every session immediately.</li>
              <li>Administrator accounts are provisioned by the academy, not self-registered.</li>
            </ul>
            <div className="border-t border-line px-5 py-3">
              <Link
                href="/portal/admin/invitations"
                className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
              >
                Review invitations →
              </Link>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
