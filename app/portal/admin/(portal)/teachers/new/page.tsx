import type { Metadata } from "next";
import Link from "next/link";
import { requireAdminPortal } from "@/lib/auth";
import { adminErrorMessage } from "@/lib/admin/messages";
import { Alert, PageHeader, Panel } from "@/components/portal/Primitives";
import { Card } from "@/components/ui/Card";
import { Field, Input } from "@/components/ui/Field";
import { buttonClass } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "Add teacher · Admin Portal",
  robots: { index: false, follow: false },
};

export default async function NewTeacherPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireAdminPortal();
  const { error } = await searchParams;

  return (
    <>
      <Link
        href="/portal/admin/teachers"
        className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
      >
        ← Teachers
      </Link>

      <div className="mt-4">
        <PageHeader
          eyebrow="People · Teachers"
          title="Add a teacher"
          description="The account is created inactive and activated when the teacher accepts the invitation and chooses a password."
        />
      </div>

      {error && (
        <div className="mt-5">
          <Alert tone="error" title="Account not created">
            {adminErrorMessage(error)}
          </Alert>
        </div>
      )}

      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card className="p-6 md:p-7">
          <form action="/api/portal/admin/teachers" method="post" className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Teacher full name" htmlFor="teacher-name" required>
                <Input
                  id="teacher-name"
                  name="full_name"
                  autoComplete="off"
                  maxLength={120}
                  required
                />
              </Field>
              <Field label="Login email" htmlFor="teacher-email" required>
                <Input
                  id="teacher-email"
                  name="email"
                  type="email"
                  autoComplete="off"
                  required
                />
              </Field>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                label="Role / title"
                htmlFor="teacher-title"
                hint="Shown in the Teacher Portal, e.g. Piano & Theory."
              >
                <Input id="teacher-title" name="title" maxLength={80} />
              </Field>
              <Field label="Instruments" htmlFor="teacher-instruments">
                <Input
                  id="teacher-instruments"
                  name="instruments"
                  maxLength={120}
                  placeholder="Piano, Keyboard"
                />
              </Field>
            </div>

            <Field label="Qualifications" htmlFor="teacher-qualifications">
              <Input id="teacher-qualifications" name="qualifications" maxLength={160} />
            </Field>

            <fieldset className="rounded-xl border border-line bg-cream/50 p-4">
              <legend className="px-1 text-[0.8125rem] font-semibold text-ink">
                Invitation delivery
              </legend>
              <div className="mt-2 space-y-2.5">
                <label className="flex items-start gap-2.5 text-[0.875rem] text-ink-muted">
                  <input
                    type="radio"
                    name="mode"
                    value="link"
                    defaultChecked
                    className="mt-0.5 h-4 w-4 accent-brand"
                  />
                  <span>
                    <span className="font-medium text-ink">Copy invitation link</span>{" "}
                    — shown once, works without email.
                  </span>
                </label>
                <label className="flex items-start gap-2.5 text-[0.875rem] text-ink-muted">
                  <input
                    type="radio"
                    name="mode"
                    value="email"
                    className="mt-0.5 h-4 w-4 accent-brand"
                  />
                  <span>
                    <span className="font-medium text-ink">Email invitation</span> —
                    requires a verified sender.
                  </span>
                </label>
              </div>
            </fieldset>

            <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
              <button type="submit" className={buttonClass("primary", "md")}>
                Create teacher account
              </button>
              <Link
                href="/portal/admin/teachers"
                className="text-[0.875rem] font-semibold text-ink-muted hover:text-ink"
              >
                Cancel
              </Link>
            </div>
          </form>
        </Card>

        <Panel title="Teacher access">
          <ul className="space-y-3 px-5 py-5 text-[0.8125rem] leading-relaxed text-ink-muted">
            <li>Sees only students assigned to them, enforced in every query.</li>
            <li>Can mark attendance, set homework and draft reports.</li>
            <li>Cannot see fees, invoices or other teachers&apos; students.</li>
            <li>Cannot publish report cards or change academy settings.</li>
          </ul>
        </Panel>
      </div>
    </>
  );
}
