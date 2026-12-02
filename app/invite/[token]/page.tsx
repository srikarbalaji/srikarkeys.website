import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AuthShell } from "@/components/portal/AuthShell";
import { Alert } from "@/components/portal/Primitives";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Field, Input } from "@/components/ui/Field";
import { buttonClass } from "@/components/ui/Button";
import { MIN_PASSWORD_LENGTH } from "@/lib/invitations/password";
import { effectiveStatus, findInvitationByToken } from "@/lib/invitations/store";
import { looksLikeInvitationToken } from "@/lib/invitations/tokens";

export const metadata: Metadata = {
  title: "Set up your account · SriKeys Academy",
  robots: { index: false, follow: false },
};

/** Rendered per request: a token is never cached. */
export const dynamic = "force-dynamic";

const errorMessages: Record<string, string> = {
  short: `Use at least ${MIN_PASSWORD_LENGTH} characters. A short phrase you remember is ideal.`,
  long: "That password is too long. Keep it under 200 characters.",
  mismatch: "The two passwords do not match.",
  empty: "Enter a password.",
  email: "Do not use your email address as your password.",
  name: "Do not use your name as your password.",
  rate: "Too many attempts from this connection. Please wait a few minutes and try again.",
  used: "This invitation has already been used. Sign in with your password instead.",
  expired: "This invitation has expired. Ask the academy for a new link.",
  deactivated: "This account is deactivated. Contact the academy.",
  invalid: "This invitation link is not valid.",
};

const roleLabels: Record<string, string> = {
  student: "Student",
  parent: "Parent / guardian",
  teacher: "Teacher",
  reset: "Password reset",
};

export default async function InvitationPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { token } = await params;
  const { error } = await searchParams;

  const invitation = looksLikeInvitationToken(token)
    ? findInvitationByToken(token)
    : undefined;
  const status = invitation ? effectiveStatus(invitation) : null;
  const blocked =
    invitation?.kind === "reset" && Boolean(invitation.userDeactivatedAt);
  const usable = Boolean(invitation && status === "pending" && !blocked);

  const message = error
    ? errorMessages[error] ??
      "We could not complete that. Check the details and try again."
    : undefined;

  if (!usable) {
    const reason =
      !invitation || status === null
        ? "This invitation link is not valid. It may have been mistyped or replaced."
        : status === "accepted"
          ? "This invitation has already been used. Sign in with the password you chose."
          : status === "expired"
            ? "This invitation has expired. Ask the academy to send a new link."
            : status === "revoked"
              ? "This invitation was revoked by the academy."
              : status === "superseded"
                ? "A newer invitation replaced this link. Use the most recent link from the academy."
                : "This account is deactivated. Contact the academy.";

    return (
      <AuthShell
        eyebrow="Account access"
        title="This link cannot be used."
        intro="Account links are single use and time limited, which keeps academy records safe."
      >
        <Card className="p-6 md:p-8">
          <Badge tone="outline">Invitation unavailable</Badge>
          <p className="type-body mt-4 text-ink-muted">{reason}</p>
          <p className="type-caption mt-3">
            Ask the academy office for a fresh invitation or reset link. We never
            send passwords by email.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/login" className={buttonClass("primary", "md")}>
              Go to sign in
            </Link>
            <Link href="/contact" className={buttonClass("secondary", "md")}>
              Contact the academy
            </Link>
          </div>
        </Card>
      </AuthShell>
    );
  }

  // Narrowing for the type checker: the branch above returns for every
  // unusable state, so this is unreachable in practice.
  if (!invitation) notFound();

  const isReset = invitation.kind === "reset";
  const passwordError =
    error && ["short", "long", "mismatch", "empty", "email", "name"].includes(error)
      ? message
      : undefined;

  return (
    <AuthShell
      eyebrow="Account access"
      title={isReset ? "Choose a new password." : "Set up your account."}
      intro={
        isReset
          ? "The academy issued a single-use reset link for your account. Choose a password only you know; this link stops working once it is used."
          : "The academy has created a portal account for you. Choose your own password to activate it — nobody at the academy can see it."
      }
      aside={
        <div className="mt-6 rounded-card border border-line bg-white/70 p-5">
          <p className="type-label text-ink-muted">Your invitation</p>
          <dl className="mt-3 space-y-2 text-[0.875rem]">
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-ink-muted">Name</dt>
              <dd className="font-medium text-ink">{invitation.userName}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-ink-muted">Email</dt>
              <dd className="break-all text-right font-medium text-ink">
                {invitation.email}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-ink-muted">Access</dt>
              <dd>
                <Badge tone="peach">
                  {roleLabels[invitation.kind] ?? invitation.kind}
                </Badge>
              </dd>
            </div>
          </dl>
        </div>
      }
    >
      <Card className="p-6 md:p-8">
        <h2 className="type-h2 text-[1.5rem]">
          {isReset ? "New password" : "Activate your account"}
        </h2>
        <p className="type-caption mt-1.5">
          This link is single use and expires soon. Your email address is fixed
          by the academy.
        </p>

        {message && !passwordError && error !== "rate" && (
          <div className="mt-5">
            <Alert tone="error" title="This link could not be used">
              {message}
            </Alert>
          </div>
        )}

        {error === "rate" && (
          <div className="mt-5">
            <Alert tone="warning" title="Please wait">
              {errorMessages.rate}
            </Alert>
          </div>
        )}

        {passwordError && (
          <div className="mt-5">
            <Alert tone="error" title="Choose a different password">
              {passwordError}
            </Alert>
          </div>
        )}

        <form
          action="/api/auth/accept-invitation"
          method="post"
          className="mt-6 space-y-4"
        >
          <input type="hidden" name="token" value={token} />

          <Field
            label="New password"
            htmlFor="invite-password"
            hint={`At least ${MIN_PASSWORD_LENGTH} characters. A short phrase is easier to remember than a single word.`}
            required
          >
            <Input
              id="invite-password"
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={MIN_PASSWORD_LENGTH}
              required
            />
          </Field>

          <Field
            label="Confirm password"
            htmlFor="invite-confirm"
            required
          >
            <Input
              id="invite-confirm"
              name="confirm"
              type="password"
              autoComplete="new-password"
              minLength={MIN_PASSWORD_LENGTH}
              required
            />
          </Field>

          <button type="submit" className={buttonClass("primary", "md", "w-full")}>
            {isReset ? "Save new password" : "Activate account"}
          </button>
        </form>

        <p className="type-caption mt-4">
          Already set up? <Link href="/login" className="font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4">Sign in</Link>.
          Need help? Email the academy — never send your password by email.
        </p>
      </Card>
    </AuthShell>
  );
}

