import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Field, Input } from "@/components/ui/Field";
import { buttonClass } from "@/components/ui/Button";

const messages: Record<string, string> = {
  invalid: "That email and password do not match an account for this portal.",
  missing: "Enter your email address and password.",
  rate: "Too many attempts. Please wait ten minutes before trying again.",
  unlinked:
    "This account is not linked to an academy record yet. Please contact the academy.",
};

const demoPassword = "SriKeys@2026";

export function LoginForm({
  portal,
  error,
  next,
  demoAccounts,
  signedInEmail,
}: {
  portal: "student" | "teacher" | "admin";
  error?: string;
  next?: string;
  demoAccounts: { role: string; email: string }[];
  /** Set when a signed-in account is not linked and must stay on this page. */
  signedInEmail?: string;
}) {
  const message = error ? (messages[error] ?? messages.invalid) : undefined;
  const showDemo = process.env.NODE_ENV !== "production";

  return (
    <Card className="p-6 md:p-8">
      <h2 className="type-h2 text-[1.75rem]">Sign in</h2>
      <p className="type-caption mt-1.5">
        Use the details issued by the academy. Every sign-in creates a new
        server-side session.
      </p>

      {message && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-brand/40 bg-brand/10 p-3.5 text-[0.875rem] leading-relaxed text-brand-deep"
        >
          {message}
        </div>
      )}

      {signedInEmail && (
        <div className="mt-5 rounded-xl border border-line bg-cream/80 p-3.5 text-[0.8125rem] leading-relaxed text-ink-muted">
          <p>
            You are signed in as{" "}
            <span className="font-semibold text-ink">{signedInEmail}</span>, but
            this account has no {portal === "teacher" ? "teacher" : "student"}{" "}
            record linked to it yet.
          </p>
          <p className="mt-1">
            Ask the academy to complete the link, then sign in again — or sign
            out to use another account.
          </p>
          <form action="/api/auth/logout" method="post" className="mt-3">
            <button type="submit" className={buttonClass("secondary", "sm")}>
              Sign out
            </button>
          </form>
        </div>
      )}

      <form action="/api/auth/login" method="post" className="mt-6 space-y-4">
        <input type="hidden" name="portal" value={portal} />
        {next && <input type="hidden" name="next" value={next} />}

        <Field label="Email address" htmlFor={`${portal}-email`} required>
          <Input
            id={`${portal}-email`}
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
          />
        </Field>

        <Field label="Password" htmlFor={`${portal}-password`} required>
          <Input
            id={`${portal}-password`}
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </Field>

        <button
          type="submit"
          className={buttonClass("primary", "md", "w-full")}
        >
          Sign in
        </button>
      </form>

      <p className="type-caption mt-4">
        Forgotten your password? Contact the academy — self-service resets are
        not enabled yet.
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-5 text-[0.8125rem]">
        {portal !== "admin" ? (
          <Link
            href={
              portal === "student"
                ? "/portal/teacher/login"
                : "/portal/student/login"
            }
            className="rounded font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 transition-colors hover:decoration-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep"
          >
            {portal === "student" ? "Teacher sign in" : "Student & parent sign in"}
          </Link>
        ) : (
          <span className="text-ink-muted">Administrator access</span>
        )}
        <Link
          href="/login"
          className="rounded text-ink-muted transition-colors hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep"
        >
          All portals
        </Link>
      </div>

      {showDemo && (
        <div className="mt-6 rounded-xl border border-line bg-cream/80 p-4">
          <p className="type-label text-ink-muted">Demo accounts · development only</p>
          <ul className="mt-2 space-y-1 text-[0.8125rem] text-ink-muted">
            {demoAccounts.map((account) => (
              <li key={account.email}>
                <span className="font-medium text-ink">{account.email}</span>
                {" — "}
                {account.role}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[0.75rem] leading-relaxed text-ink-muted">
            Password: <span className="font-semibold text-ink">{demoPassword}</span>.
            These are seeded demo accounts. Real accounts must be created with
            their own passwords; this shared password is never used in
            production.
          </p>
        </div>
      )}
    </Card>
  );
}
