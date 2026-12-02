import type { Metadata } from "next";
import Link from "next/link";
import { requireAdminPortal, roleLabels } from "@/lib/auth";
import { adminProfile } from "@/lib/admin/profile";
import { adminErrorMessage } from "@/lib/admin/messages";
import { passwordErrorMessages } from "@/lib/portal/password-messages";
import { Alert, PageHeader, Panel } from "@/components/portal/Primitives";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Field, Input } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { MIN_PASSWORD_LENGTH } from "@/lib/invitations/password";
import { formatDateTime, formatShortDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Profile · Admin Portal",
  robots: { index: false, follow: false },
};

const messages = {
  ...passwordErrorMessages,
  short: `Use at least ${MIN_PASSWORD_LENGTH} characters.`,
};

export default async function AdminProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; password?: string; error?: string }>;
}) {
  const { user } = await requireAdminPortal();
  const { saved, password, error } = await searchParams;
  const profile = adminProfile(user.id);

  const errorMessage = error
    ? error in messages
      ? messages[error as keyof typeof messages]
      : adminErrorMessage(error)
    : undefined;

  return (
    <>
      <PageHeader
        eyebrow="Account"
        title="Your profile"
        description="Your name, contact number and sign-in security. Your email address is the academy sign-in and can only be changed by the office."
        actions={
          <Link
            href="/portal/admin/account-security"
            className="rounded-pill border border-line bg-white px-4 py-2 text-[0.875rem] font-semibold text-ink hover:border-brand"
          >
            Account &amp; security
          </Link>
        }
      />

      {saved === "1" && (
        <div className="mt-5">
          <Alert tone="success" title="Profile saved">
            Your details are updated everywhere your name appears in the portal.
          </Alert>
        </div>
      )}
      {password === "1" && (
        <div className="mt-5">
          <Alert tone="success" title="Password changed">
            Every other session was signed out. Use the new password next time.
          </Alert>
        </div>
      )}
      {errorMessage && (
        <div className="mt-5">
          <Alert tone="error" title="Not saved">
            {errorMessage}
          </Alert>
        </div>
      )}

      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Panel
          title="Profile details"
          description="These details identify you across the admin portal."
        >
          <form action="/api/portal/profile" method="post" className="space-y-4 px-5 py-5">
            <input type="hidden" name="return_to" value="/portal/admin/profile" />

            <Field label="Full name" htmlFor="full_name" required>
              <Input
                id="full_name"
                name="full_name"
                required
                minLength={2}
                maxLength={120}
                autoComplete="name"
                defaultValue={profile?.fullName ?? user.fullName}
              />
            </Field>

            <Field
              label="Email address"
              htmlFor="profile-email"
              hint="Used to sign in. Contact the academy office to change it."
            >
              <Input
                id="profile-email"
                type="email"
                value={profile?.email ?? user.email}
                readOnly
                disabled
              />
            </Field>

            <Field
              label="Contact number"
              htmlFor="phone"
              hint="Optional. Include the country code, for example +91 90000 00000."
            >
              <Input
                id="phone"
                name="phone"
                type="tel"
                maxLength={24}
                autoComplete="tel"
                defaultValue={profile?.phone ?? user.phone ?? ""}
                placeholder="+91 90000 00000"
              />
            </Field>

            <fieldset className="rounded-xl border border-line p-4">
              <legend className="px-1 text-[0.8125rem] font-semibold text-ink">
                Notifications
              </legend>
              <p className="mt-1 text-[0.75rem] text-ink-muted">
                Applies to notices and updates sent to this account.
              </p>
              <div className="mt-3 space-y-2.5">
                <label htmlFor="notification_in_app" className="flex items-start gap-3 text-[0.875rem]">
                  <input
                    id="notification_in_app"
                    name="notification_in_app"
                    type="checkbox"
                    defaultChecked={(profile?.notificationInApp ?? 1) === 1}
                    className="mt-0.5 h-[1.1rem] w-[1.1rem] rounded-[6px] border border-line accent-brand"
                  />
                  <span className="text-ink-muted">Show notifications inside the portal</span>
                </label>
                <label htmlFor="notification_email" className="flex items-start gap-3 text-[0.875rem]">
                  <input
                    id="notification_email"
                    name="notification_email"
                    type="checkbox"
                    defaultChecked={(profile?.notificationEmail ?? 1) === 1}
                    className="mt-0.5 h-[1.1rem] w-[1.1rem] rounded-[6px] border border-line accent-brand"
                  />
                  <span className="text-ink-muted">Send important updates by email</span>
                </label>
              </div>
            </fieldset>

            <Button type="submit">Save profile</Button>
          </form>
        </Panel>

        <div className="space-y-5">
          <Card className="p-5">
            <h2 className="type-h4">Account</h2>
            <dl className="mt-4 divide-y divide-line text-[0.875rem]">
              {[
                { label: "Role", value: roleLabels[user.role] },
                {
                  label: "Status",
                  value: profile?.deactivatedAt ? "Deactivated" : "Active",
                },
                {
                  label: "Member since",
                  value: profile ? formatShortDate(profile.createdAt) : "—",
                },
                {
                  label: "Last sign-in",
                  value: profile?.lastLoginAt
                    ? formatDateTime(profile.lastLoginAt)
                    : "No sign-in recorded",
                },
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
            <p className="mt-3 flex items-center gap-2 text-[0.75rem] text-ink-muted">
              <Badge tone="leaf">Administrator</Badge>
              Full academy access
            </p>
          </Card>

          <Panel
            title="Change your password"
            description="You will stay signed in on this device; all other sessions end."
          >
            <form action="/api/portal/password" method="post" className="space-y-4 px-5 py-5">
              <input type="hidden" name="return_to" value="/portal/admin/profile" />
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
              <Button type="submit">Change password</Button>
            </form>
          </Panel>
        </div>
      </div>
    </>
  );
}
