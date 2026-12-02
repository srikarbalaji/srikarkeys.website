import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireTeacherPortal } from "@/lib/auth";
import { Alert, PageHeader, Panel, StatTile } from "@/components/portal/Primitives";
import { VisibilityBadge } from "@/components/portal/TeacherBadges";
import { Card } from "@/components/ui/Card";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { buttonClass } from "@/components/ui/Button";
import { formatDate } from "@/lib/format";
import { istToday } from "@/lib/portal/overview";
import {
  observationCounts,
  observationsForStudent,
} from "@/lib/portal/teacher-data";
import {
  observationCategories,
  observationCategoryLabels,
  teacherErrorMessage,
} from "@/lib/portal/teacher-messages";

export const metadata: Metadata = {
  title: "Progress observations · Teacher Portal",
  robots: { index: false, follow: false },
};

export default async function StudentObservationsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const { teacher, students } = await requireTeacherPortal();
  const { id } = await params;
  const { saved, error } = await searchParams;

  // The student must be on this teacher's assigned list.
  const student = students.find((entry) => entry.id === id);
  if (!student) notFound();

  const rows = observationsForStudent(teacher.id, id);
  const counts = observationCounts(teacher.id, id);
  const returnTo = `/portal/teacher/students/${id}/observations`;

  return (
    <>
      <Link
        href={`/portal/teacher/students/${id}`}
        className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
      >
        ← {student.fullName}
      </Link>

      <div className="mt-4">
        <PageHeader
          eyebrow="Progress observations"
          title={student.fullName}
          description="Record what you observe in lessons. Internal notes stay with authorised staff; shared observations are written as family-visible feedback."
        />
      </div>

      {saved === "shared" && (
        <div className="mt-5">
          <Alert tone="success" title="Observation saved as shared">
            It now appears in the student&apos;s latest feedback, which their
            linked parent can also read.
          </Alert>
        </div>
      )}
      {saved === "internal" && (
        <div className="mt-5">
          <Alert tone="success" title="Internal observation saved">
            Only authorised staff can read this note. It is never shown to the
            student or their parent.
          </Alert>
        </div>
      )}
      {error && (
        <div className="mt-5">
          <Alert tone="error" title="Observation not saved">
            {teacherErrorMessage(error)}
          </Alert>
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Observations"
          value={rows.length}
          hint="Recorded by you"
          icon="reports"
          tone="peach"
        />
        <StatTile
          label="Shared"
          value={counts.shared}
          hint="Family-visible feedback"
          icon="users"
          tone="leaf"
        />
        <StatTile
          label="Internal"
          value={counts.internal}
          hint="Staff only"
          icon="shield"
          tone="cream"
        />
        <StatTile
          label="Programme"
          value={student.level}
          hint={student.programme}
          icon="music"
        />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Panel
          title="Observation history"
          description="Newest first. Internal notes are never published."
        >
          {rows.length === 0 ? (
            <p className="px-5 py-6 text-[0.875rem] text-ink-muted">
              No observations recorded for {student.fullName} yet.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {rows.map((row) => (
                <li key={row.id} className="px-5 py-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[0.75rem] font-semibold uppercase tracking-[0.08em] text-brand-deep">
                      {row.subject ?? "Observation"}
                    </p>
                    <VisibilityBadge visibility={row.visibility} />
                  </div>
                  <p className="mt-2 whitespace-pre-line text-[0.9375rem] leading-relaxed text-ink">
                    {row.body}
                  </p>
                  <p className="mt-2 text-[0.75rem] text-ink-muted">
                    {formatDate(row.observedOn ?? row.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <div className="space-y-5">
          <Panel
            title="Record an observation"
            description="Date, category and what you noticed."
          >
            <form
              action="/api/portal/teacher/observations"
              method="post"
              className="space-y-4 px-5 py-5"
            >
              <input type="hidden" name="student_id" value={student.id} />
              <input type="hidden" name="return_to" value={returnTo} />

              <Field label="Date observed" htmlFor="obs-date" required>
                <Input
                  id="obs-date"
                  name="observed_on"
                  type="date"
                  defaultValue={istToday()}
                  max={istToday()}
                  required
                />
              </Field>

              <Field label="Category" htmlFor="obs-category" required>
                <Select id="obs-category" name="category" defaultValue="lesson" required>
                  {observationCategories.map((entry) => (
                    <option key={entry.key} value={entry.key}>
                      {entry.label}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field
                label="Observation"
                htmlFor="obs-body"
                hint="Be specific and factual. This is a record of what you saw and heard."
                required
              >
                <Textarea
                  id="obs-body"
                  name="body"
                  rows={6}
                  maxLength={4000}
                  required
                  placeholder="For example: right-hand fingering is secure; the wrist lifts on the fifth finger during the scale."
                />
              </Field>

              <fieldset className="rounded-xl border border-line bg-cream/40 p-4">
                <legend className="px-1 text-[0.8125rem] font-semibold text-ink">
                  Who can read this?
                </legend>
                <div className="mt-2 space-y-2">
                  <label className="flex items-start gap-2.5 text-[0.8125rem] text-ink">
                    <input
                      type="radio"
                      name="visibility"
                      value="shared"
                      defaultChecked
                      className="mt-0.5 h-4 w-4 accent-brand"
                    />
                    <span>
                      <span className="font-semibold">Shared</span>
                      <span className="block text-[0.75rem] leading-relaxed text-ink-muted">
                        Stored as family-visible feedback for this student.
                      </span>
                    </span>
                  </label>
                  <label className="flex items-start gap-2.5 text-[0.8125rem] text-ink">
                    <input
                      type="radio"
                      name="visibility"
                      value="private"
                      className="mt-0.5 h-4 w-4 accent-brand"
                    />
                    <span>
                      <span className="font-semibold">Internal only</span>
                      <span className="block text-[0.75rem] leading-relaxed text-ink-muted">
                        Staff only. Never shown to the student or parent and
                        never published automatically.
                      </span>
                    </span>
                  </label>
                </div>
              </fieldset>

              <button type="submit" className={buttonClass("primary", "md")}>
                Save observation
              </button>
            </form>
          </Panel>

          <Card className="p-5">
            <h2 className="type-h4">How observations are used</h2>
            <ul className="mt-3 space-y-2 text-[0.8125rem] leading-relaxed text-ink-muted">
              <li>
                Shared observations are read by the student dashboard and their
                linked parent. Internal observations are filtered out in SQL, not
                by hiding them in the interface.
              </li>
              <li>
                Observations inform your report drafts. They are not published
                as a report card.
              </li>
              <li>Only you and authorised academy staff can read these entries.</li>
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
