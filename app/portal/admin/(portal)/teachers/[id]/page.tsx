import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdminPortal } from "@/lib/auth";
import {
  getAdminTeacher,
  listStudentOptions,
} from "@/lib/admin/accounts";
import {
  adminErrorMessage,
  invitationDeliveryLabels,
} from "@/lib/admin/messages";
import {
  Alert,
  DataTable,
  EmptyState,
  PageHeader,
  Panel,
  type Column,
} from "@/components/portal/Primitives";
import { Badge } from "@/components/ui/Badge";
import { buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { InvitationStatusBadge } from "@/components/admin/InvitationStatus";
import { formatDateTime, formatShortDate } from "@/lib/format";
import { effectiveStatus, type InvitationRecord } from "@/lib/invitations/store";

export const metadata: Metadata = {
  title: "Teacher record · Admin Portal",
  robots: { index: false, follow: false },
};

export default async function AdminTeacherPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    saved?: string;
    created?: string;
    access?: string;
    reset?: string;
    assigned?: string;
    mail?: string;
    revoked?: string;
    error?: string;
  }>;
}) {
  await requireAdminPortal();
  const { id } = await params;
  const query = await searchParams;
  const teacher = getAdminTeacher(id);
  if (!teacher) notFound();

  const students = listStudentOptions();
  const returnTo = `/portal/admin/teachers/${teacher.id}`;

  const invitationColumns: Column<InvitationRecord>[] = [
    {
      key: "kind",
      header: "Type",
      cell: (row) => (row.kind === "reset" ? "Password reset" : "Account"),
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => <InvitationStatusBadge status={effectiveStatus(row)} />,
    },
    {
      key: "created",
      header: "Created",
      secondary: true,
      cell: (row) => formatShortDate(row.createdAt),
    },
    {
      key: "delivery",
      header: "Email",
      secondary: true,
      cell: (row) => invitationDeliveryLabels[row.deliveryStatus] ?? row.deliveryStatus,
    },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (row) => {
        const status = effectiveStatus(row);
        if (status === "accepted") {
          return (
            <span className="text-[0.75rem] text-ink-muted">
              {row.acceptedAt ? formatShortDate(row.acceptedAt) : "Used"}
            </span>
          );
        }
        if (status === "revoked" || status === "superseded") {
          return <span className="text-[0.75rem] text-ink-muted">Closed</span>;
        }
        return (
          <div className="flex flex-wrap justify-end gap-2">
            <form action={`/api/portal/admin/invitations/${row.id}`} method="post">
              <input type="hidden" name="action" value="email" />
              <input type="hidden" name="return_to" value={returnTo} />
              <button type="submit" className={buttonClass("secondary", "sm")}>
                Send email
              </button>
            </form>
            <form action={`/api/portal/admin/invitations/${row.id}`} method="post">
              <input type="hidden" name="action" value="link" />
              <input type="hidden" name="return_to" value={returnTo} />
              <button type="submit" className={buttonClass("secondary", "sm")}>
                New link
              </button>
            </form>
            <form action={`/api/portal/admin/invitations/${row.id}`} method="post">
              <input type="hidden" name="action" value="revoke" />
              <input type="hidden" name="return_to" value={returnTo} />
              <button
                type="submit"
                className="rounded text-[0.8125rem] font-semibold text-ink-muted underline decoration-line underline-offset-4 hover:text-brand-deep"
              >
                Revoke
              </button>
            </form>
          </div>
        );
      },
    },
  ];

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
          eyebrow="Teacher record"
          title={teacher.fullName}
          description={`${teacher.title ?? "Teacher"}${
            teacher.instruments ? ` · ${teacher.instruments}` : ""
          }`}
          actions={
            <Badge tone={teacher.deactivatedAt ? "outline" : "leaf"}>
              {teacher.deactivatedAt ? "Account deactivated" : "Account active"}
            </Badge>
          }
        />
      </div>

      {query.saved === "1" && (
        <div className="mt-5">
          <Alert tone="success" title="Teacher updated">
            Profile details are saved.
          </Alert>
        </div>
      )}
      {query.created === "1" && (
        <div className="mt-5">
          <Alert tone="success" title="Account created">
            The account stays inactive until the invitation is accepted.
          </Alert>
        </div>
      )}
      {query.assigned === "1" && (
        <div className="mt-5">
          <Alert tone="success" title="Assignments saved">
            The teacher&apos;s portal now reflects this student list.
          </Alert>
        </div>
      )}
      {query.access === "activated" && (
        <div className="mt-5">
          <Alert tone="success" title="Account activated">
            The teacher can sign in with their existing password.
          </Alert>
        </div>
      )}
      {query.access === "deactivated" && (
        <div className="mt-5">
          <Alert tone="warning" title="Account deactivated">
            Every session was cleared. Teaching records are preserved.
          </Alert>
        </div>
      )}
      {query.reset === "sent" && (
        <div className="mt-5">
          <Alert tone="success" title="Reset link emailed">
            If email is not configured, issue a link and share it manually.
          </Alert>
        </div>
      )}
      {query.revoked === "1" && (
        <div className="mt-5">
          <Alert tone="warning" title="Invitation revoked">
            The link no longer works.
          </Alert>
        </div>
      )}
      {query.mail && (
        <div className="mt-5">
          <Alert
            tone={query.mail === "sent" ? "success" : "warning"}
            title={query.mail === "sent" ? "Invitation email sent" : "Email not delivered"}
          >
            {query.mail === "sent"
              ? "The provider accepted the message."
              : "Use New link to copy a fresh single-use link."}
          </Alert>
        </div>
      )}
      {query.error && (
        <div className="mt-5">
          <Alert tone="error" title="Action not completed">
            {adminErrorMessage(query.error)}
          </Alert>
        </div>
      )}

      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <Panel title="Teacher details" description="Shown in the Teacher Portal.">
            <form
              action={`/api/portal/admin/teachers/${teacher.id}/update`}
              method="post"
              className="space-y-5 px-5 py-5"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name" htmlFor="teacher-edit-name" required>
                  <Input
                    id="teacher-edit-name"
                    name="full_name"
                    defaultValue={teacher.fullName}
                    maxLength={120}
                    required
                  />
                </Field>
                <Field label="Role / title" htmlFor="teacher-edit-title">
                  <Input
                    id="teacher-edit-title"
                    name="title"
                    defaultValue={teacher.title ?? ""}
                    maxLength={80}
                  />
                </Field>
                <Field label="Instruments" htmlFor="teacher-edit-instruments">
                  <Input
                    id="teacher-edit-instruments"
                    name="instruments"
                    defaultValue={teacher.instruments ?? ""}
                    maxLength={120}
                  />
                </Field>
                <Field label="Qualifications" htmlFor="teacher-edit-qualifications">
                  <Input
                    id="teacher-edit-qualifications"
                    name="qualifications"
                    defaultValue={teacher.qualifications ?? ""}
                    maxLength={160}
                  />
                </Field>
              </div>
              <Field label="Biography" htmlFor="teacher-edit-bio">
                <Textarea
                  id="teacher-edit-bio"
                  name="bio"
                  defaultValue={teacher.bio ?? ""}
                  rows={4}
                  maxLength={1200}
                />
              </Field>
              <div className="border-t border-line pt-4">
                <button type="submit" className={buttonClass("primary", "md")}>
                  Save teacher
                </button>
              </div>
            </form>
          </Panel>

          <Panel
            title="Assigned students"
            description="Only these students appear in the teacher's portal."
          >
            <form
              action={`/api/portal/admin/teachers/${teacher.id}/students`}
              method="post"
              className="px-5 py-5"
            >
              {students.length === 0 ? (
                <p className="text-[0.875rem] text-ink-muted">
                  No student records exist yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {students.map((student) => (
                    <label
                      key={student.id}
                      className="flex items-start gap-2.5 text-[0.875rem] text-ink"
                    >
                      <input
                        type="checkbox"
                        name="student_ids"
                        value={student.id}
                        defaultChecked={teacher.students.some(
                          (assigned) => assigned.id === student.id,
                        )}
                        className="mt-0.5 h-4 w-4 rounded border-line accent-brand"
                      />
                      <span>
                        {student.fullName}
                        <span className="block text-[0.75rem] text-ink-muted">
                          {student.programme}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              )}
              <div className="mt-4 border-t border-line pt-4">
                <button type="submit" className={buttonClass("secondary", "md")}>
                  Save assignments
                </button>
              </div>
            </form>
          </Panel>

          <Panel
            title="Invitations"
            description="Single use; a new link replaces the previous one."
            action={
              <Link
                href="/portal/admin/invitations"
                className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
              >
                All invitations
              </Link>
            }
          >
            <DataTable
              caption="Invitations for this teacher account"
              columns={invitationColumns}
              rows={teacher.invitations}
              getRowKey={(row) => row.id}
              empty={
                <EmptyState
                  icon="enquiries"
                  title="No invitations yet"
                  description="Issue a link or email from the actions above, or reset access."
                />
              }
            />
          </Panel>
        </div>

        <div className="space-y-5">
          <Card className="p-5">
            <h2 className="type-h4">Account</h2>
            <dl className="mt-4 divide-y divide-line text-[0.875rem]">
              {[
                { label: "Login email", value: teacher.email },
                {
                  label: "Last sign-in",
                  value: teacher.lastLoginAt
                    ? formatDateTime(teacher.lastLoginAt)
                    : "Never",
                },
                {
                  label: "Students",
                  value: String(teacher.students.length),
                },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-baseline justify-between gap-4 py-2.5"
                >
                  <dt className="text-[0.8125rem] text-ink-muted">{row.label}</dt>
                  <dd className="max-w-[60%] break-words text-right font-medium text-ink">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </Card>

          <Panel title="Access">
            <div className="space-y-4 px-5 py-5">
              <form
                action={`/api/portal/admin/teachers/${teacher.id}/access`}
                method="post"
              >
                <input
                  type="hidden"
                  name="action"
                  value={teacher.deactivatedAt ? "activate" : "deactivate"}
                />
                <button
                  type="submit"
                  className={buttonClass(
                    teacher.deactivatedAt ? "secondary" : "ghost",
                    "sm",
                  )}
                >
                  {teacher.deactivatedAt ? "Activate account" : "Deactivate account"}
                </button>
                <p className="mt-2 text-[0.75rem] leading-relaxed text-ink-muted">
                  Deactivation clears every session and keeps all teaching
                  records.
                </p>
              </form>

              <form
                action={`/api/portal/admin/teachers/${teacher.id}/access`}
                method="post"
                className="space-y-3 border-t border-line pt-4"
              >
                <input type="hidden" name="action" value="reset" />
                <label className="block text-[0.8125rem] font-semibold text-ink">
                  Reset account access
                </label>
                <Select name="mode" defaultValue="link" aria-label="Reset delivery">
                  <option value="link">Show a one-hour reset link</option>
                  <option value="email">Email a reset link</option>
                </Select>
                <button type="submit" className={buttonClass("secondary", "sm")}>
                  Issue reset link
                </button>
              </form>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
