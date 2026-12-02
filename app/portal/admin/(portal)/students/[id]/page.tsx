import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdminPortal } from "@/lib/auth";
import {
  getAdminStudent,
  listCourses,
  listTeacherOptions,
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
import { Field, Input, Select } from "@/components/ui/Field";
import { InvitationStatusBadge } from "@/components/admin/InvitationStatus";
import { formatDate, formatDateTime, formatShortDate } from "@/lib/format";
import {
  effectiveStatus,
  type InvitationRecord,
} from "@/lib/invitations/store";

export const metadata: Metadata = {
  title: "Student record · Admin Portal",
  robots: { index: false, follow: false },
};

export default async function AdminStudentPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    saved?: string;
    created?: string;
    access?: string;
    reset?: string;
    parent?: string;
    mail?: string;
    revoked?: string;
    error?: string;
  }>;
}) {
  await requireAdminPortal();
  const { id } = await params;
  const query = await searchParams;
  const student = getAdminStudent(id);
  if (!student) notFound();

  const teachers = listTeacherOptions();
  const courses = listCourses();
  const returnTo = `/portal/admin/students/${student.id}`;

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
      key: "expires",
      header: "Expires",
      secondary: true,
      cell: (row) => formatDateTime(row.expiresAt),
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

  const notices: { tone: "success" | "warning" | "info"; title: string; body: string }[] = [];
  if (query.saved === "1") {
    notices.push({
      tone: "success",
      title: "Student record updated",
      body: "Details, course and teacher assignments are saved.",
    });
  }
  if (query.created === "1") {
    notices.push({
      tone: "success",
      title: "Account created",
      body: "The account stays inactive until the invitation is accepted.",
    });
  }
  if (query.access === "activated") {
    notices.push({
      tone: "success",
      title: "Account activated",
      body: "The account can sign in with its existing password.",
    });
  }
  if (query.access === "deactivated") {
    notices.push({
      tone: "warning",
      title: "Account deactivated",
      body: "Every session was cleared. Academic and financial records are unchanged.",
    });
  }
  if (query.reset === "sent") {
    notices.push({
      tone: "success",
      title: "Reset link emailed",
      body: "If delivery is not configured, issue a reset link instead and share it manually.",
    });
  }
  if (query.parent === "linked") {
    notices.push({
      tone: "success",
      title: "Parent linked",
      body: "The existing parent account can now see this student.",
    });
  }
  if (query.parent === "invited") {
    notices.push({
      tone: "success",
      title: "Parent account created",
      body: "A parent invitation was issued. Find it under Invitations.",
    });
  }
  if (query.parent === "unlinked") {
    notices.push({
      tone: "warning",
      title: "Parent unlinked",
      body: "The parent can no longer see this student. Their account is preserved.",
    });
  }
  if (query.revoked === "1") {
    notices.push({
      tone: "warning",
      title: "Invitation revoked",
      body: "The link no longer works. Issue a new invitation if needed.",
    });
  }
  if (query.mail) {
    notices.push({
      tone: query.mail === "sent" ? "success" : "warning",
      title:
        query.mail === "sent"
          ? "Invitation email sent"
          : "Email not delivered",
      body:
        query.mail === "sent"
          ? "The provider accepted the message."
          : "Use New link to copy a fresh single-use link and share it privately.",
    });
  }

  return (
    <>
      <Link
        href="/portal/admin/students"
        className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
      >
        ← Students
      </Link>

      <div className="mt-4">
        <PageHeader
          eyebrow="Student record"
          title={student.fullName}
          description={`${student.programme} · ${student.level} · joined ${formatDate(student.joinedOn)}`}
          actions={
            <>
              <Badge tone={student.deactivatedAt ? "outline" : "leaf"}>
                {student.deactivatedAt ? "Account deactivated" : "Account active"}
              </Badge>
              <Badge tone="peach">{student.email}</Badge>
            </>
          }
        />
      </div>

      {query.error && (
        <div className="mt-5">
          <Alert tone="error" title="Action not completed">
            {adminErrorMessage(query.error)}
          </Alert>
        </div>
      )}

      {notices.map((notice) => (
        <div key={notice.title} className="mt-5">
          <Alert tone={notice.tone} title={notice.title}>
            {notice.body}
          </Alert>
        </div>
      ))}

      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <Panel
            title="Student details"
            description="Login email cannot be changed here; issue access again if it must change."
          >
            <form
              action={`/api/portal/admin/students/${student.id}/update`}
              method="post"
              className="space-y-5 px-5 py-5"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name" htmlFor="edit-name" required>
                  <Input
                    id="edit-name"
                    name="full_name"
                    defaultValue={student.fullName}
                    maxLength={120}
                    required
                  />
                </Field>
                <Field label="Date of birth" htmlFor="edit-dob">
                  <Input
                    id="edit-dob"
                    name="date_of_birth"
                    type="date"
                    defaultValue={student.dateOfBirth ?? ""}
                  />
                </Field>
                <Field label="Level" htmlFor="edit-level">
                  <Input
                    id="edit-level"
                    name="level"
                    defaultValue={student.level}
                    maxLength={40}
                  />
                </Field>
                <Field label="Guardian name" htmlFor="edit-guardian">
                  <Input
                    id="edit-guardian"
                    name="guardian_name"
                    defaultValue={student.guardianName ?? ""}
                    maxLength={120}
                  />
                </Field>
                <Field
                  label="Contact email"
                  htmlFor="edit-contact"
                  hint="For correspondence; sign-in stays on the login email."
                >
                  <Input
                    id="edit-contact"
                    name="contact_email"
                    type="email"
                    defaultValue={student.contactEmail ?? ""}
                  />
                </Field>
                <Field
                  label="Add course"
                  htmlFor="edit-course"
                  hint="Existing enrolments are preserved."
                >
                  <Select id="edit-course" name="course_id" defaultValue="">
                    <option value="">No change</option>
                    {courses.map((course) => (
                      <option key={course.id} value={course.id}>
                        {course.title} · {course.level}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

              <fieldset className="rounded-xl border border-line bg-cream/40 p-4">
                <legend className="px-1 text-[0.8125rem] font-semibold text-ink">
                  Assigned teachers
                </legend>
                <p className="mt-1 text-[0.75rem] leading-relaxed text-ink-muted">
                  The first selected teacher is the primary teacher. Unchecking
                  everyone removes their access to this record.
                </p>
                <div className="mt-3 space-y-2">
                  {teachers.length === 0 && (
                    <p className="text-[0.8125rem] text-ink-muted">
                      No active teacher accounts yet.
                    </p>
                  )}
                  {teachers.map((teacher) => (
                    <label
                      key={teacher.id}
                      className="flex items-center gap-2.5 text-[0.875rem] text-ink"
                    >
                      <input
                        type="checkbox"
                        name="teacher_ids"
                        value={teacher.id}
                        defaultChecked={student.teachers.some(
                          (assigned) => assigned.id === teacher.id,
                        )}
                        className="h-4 w-4 rounded border-line accent-brand"
                      />
                      {teacher.name}
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="border-t border-line pt-4">
                <button type="submit" className={buttonClass("primary", "md")}>
                  Save student
                </button>
              </div>
            </form>
          </Panel>

          <Panel
            title="Invitations"
            description="Each link is single use. Issuing a new link replaces the previous one."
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
              caption="Invitations for this student account"
              columns={invitationColumns}
              rows={student.invitations}
              getRowKey={(row) => row.id}
              empty={
                <EmptyState
                  icon="enquiries"
                  title="No invitations yet"
                  description="Open Invitations to issue one, or reset access to create a password link."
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
                { label: "Login email", value: student.email },
                {
                  label: "Last sign-in",
                  value: student.lastLoginAt
                    ? formatDateTime(student.lastLoginAt)
                    : "Never",
                },
                {
                  label: "Status",
                  value: student.deactivatedAt ? "Deactivated" : "Active",
                },
                {
                  label: "Courses",
                  value:
                    student.courses.length > 0
                      ? student.courses.map((course) => course.title).join(", ")
                      : "None enrolled",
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

          <Panel title="Access" description="Server-side checks apply immediately.">
            <div className="space-y-4 px-5 py-5">
              <form
                action={`/api/portal/admin/students/${student.id}/access`}
                method="post"
              >
                <input
                  type="hidden"
                  name="action"
                  value={student.deactivatedAt ? "activate" : "deactivate"}
                />
                <button
                  type="submit"
                  className={buttonClass(
                    student.deactivatedAt ? "secondary" : "ghost",
                    "sm",
                  )}
                >
                  {student.deactivatedAt ? "Activate account" : "Deactivate account"}
                </button>
                <p className="mt-2 text-[0.75rem] leading-relaxed text-ink-muted">
                  Deactivation clears every session and keeps all academic and
                  financial records.
                </p>
              </form>

              <div className="border-t border-line pt-4">
                <form
                  action={`/api/portal/admin/students/${student.id}/access`}
                  method="post"
                  className="space-y-3"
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
                  <p className="text-[0.75rem] leading-relaxed text-ink-muted">
                    The link expires after one hour and signs out every existing
                    session when used.
                  </p>
                </form>
              </div>
            </div>
          </Panel>

          <Panel title="Parents & guardians" description="Linked family accounts.">
            <div className="px-5 py-5">
              {student.parents.length === 0 ? (
                <p className="text-[0.875rem] text-ink-muted">
                  No parent account is linked to this student.
                </p>
              ) : (
                <ul className="divide-y divide-line">
                  {student.parents.map((parent) => (
                    <li
                      key={parent.userId}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0"
                    >
                      <div>
                        <p className="text-[0.875rem] font-semibold text-ink">
                          {parent.name}
                        </p>
                        <p className="text-[0.75rem] text-ink-muted">
                          {parent.email} · {parent.relationship}
                        </p>
                      </div>
                      <form
                        action={`/api/portal/admin/students/${student.id}/parent`}
                        method="post"
                      >
                        <input type="hidden" name="action" value="unlink" />
                        <input
                          type="hidden"
                          name="parent_user_id"
                          value={parent.userId}
                        />
                        <button type="submit" className={buttonClass("quiet", "sm")}>
                          Unlink
                        </button>
                      </form>
                    </li>
                  ))}
                </ul>
              )}

              <form
                action={`/api/portal/admin/students/${student.id}/parent`}
                method="post"
                className="mt-5 space-y-3 border-t border-line pt-4"
              >
                <input type="hidden" name="action" value="link" />
                <Field
                  label="Link a parent"
                  htmlFor="parent-email"
                  hint="Existing parent accounts are linked; new addresses get an invitation."
                >
                  <Input
                    id="parent-email"
                    name="parent_email"
                    type="email"
                    placeholder="parent@example.com"
                  />
                </Field>
                <Input
                  name="guardian_name"
                  placeholder="Parent name (optional)"
                  aria-label="Parent name"
                  defaultValue={student.guardianName ?? ""}
                />
                <Select name="mode" defaultValue="link" aria-label="Parent invitation delivery">
                  <option value="link">Show the invitation link</option>
                  <option value="email">Email the invitation</option>
                </Select>
                <button type="submit" className={buttonClass("secondary", "sm")}>
                  Link / invite parent
                </button>
              </form>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
