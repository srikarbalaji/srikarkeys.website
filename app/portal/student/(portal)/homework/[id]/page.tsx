import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStudentPortal } from "@/lib/auth";
import { Alert, Panel } from "@/components/portal/Primitives";
import { Badge } from "@/components/ui/Badge";
import { formatDateTime, formatShortDate } from "@/lib/format";
import { homeworkDetail } from "@/lib/portal/student-data";

export const metadata: Metadata = {
  title: "Homework · Student & Parent Portal",
  robots: { index: false, follow: false },
};

const errorMessages: Record<string, string> = {
  missing: "That assignment could not be found on your account.",
  closed: "This homework is no longer open for submission.",
  reviewed: "Your teacher has already reviewed this homework, so it can no longer be resubmitted.",
  empty: "Add a note or attach a file before submitting.",
  file: "The file could not be uploaded. Use a PDF, image, audio or document under 50 MB.",
  account: "Your student record is not linked to this account. Contact the academy.",
};

const categoryLabels: Record<string, string> = {
  piano_practice: "Piano practice",
  keyboard_practice: "Keyboard practice",
  music_theory: "Music theory",
  theory_worksheet: "Theory worksheet",
  sheet_music: "Sheet music",
  listening: "Listening",
  other: "General",
};

const statusTone = {
  pending: "peach",
  overdue: "orange",
  submitted: "sun",
  reviewed: "leaf",
} as const;

export default async function HomeworkDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ submitted?: string; error?: string }>;
}) {
  const { user, students } = await requireStudentPortal();
  const { id } = await params;
  const { submitted, error } = await searchParams;

  // The assignment decides which child it belongs to; only linked students are
  // ever queried, so another family's assignment cannot resolve.
  const match = students
    .map((child) => ({ child, detail: homeworkDetail(child.id, id) }))
    .find((entry) => entry.detail);
  if (!match?.detail) notFound();

  const { child, detail } = match;
  const canSubmit = user.role === "student" && detail.displayStatus !== "reviewed";
  const returnTo = `/portal/student/homework/${detail.id}`;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2 text-[0.8125rem] text-ink-muted">
        <Link href="/portal/student/homework" className="hover:text-ink">
          Homework
        </Link>
        <span aria-hidden>/</span>
        <span className="text-ink">{detail.title}</span>
      </div>

      {submitted === "1" && (
        <div className="mb-4">
          <Alert tone="success" title="Submission received">
            Your work was submitted. {detail.teacherName} will review it during the
            next class and add feedback here.
          </Alert>
        </div>
      )}
      {error && (
        <div className="mb-4">
          <Alert tone="error" title="Submission not saved">
            {errorMessages[error] ?? "Something went wrong. Please try again."}
          </Alert>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <Panel title="Assignment">
            <div className="space-y-4 px-5 py-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={statusTone[detail.displayStatus]}>
                  {detail.displayStatus}
                </Badge>
                {detail.category && (
                  <Badge tone="outline">
                    {categoryLabels[detail.category] ?? detail.category}
                  </Badge>
                )}
                <span className="text-[0.8125rem] text-ink-muted">
                  Due {formatShortDate(detail.dueAt)}
                </span>
              </div>
              <div>
                <h1 className="font-display text-[1.5rem] font-semibold leading-tight tracking-[-0.02em] text-ink">
                  {detail.title}
                </h1>
                <p className="mt-1 text-[0.875rem] text-ink-muted">
                  {detail.courseTitle} · {detail.courseLevel} · {detail.teacherName}
                </p>
                <p className="text-[0.8125rem] text-ink-muted">
                  For {child.fullName}
                </p>
              </div>
              <div className="whitespace-pre-line text-[0.9375rem] leading-relaxed text-ink-muted">
                {detail.instructions}
              </div>
              {detail.studentInstructions && (
                <div className="rounded-xl border border-brand/20 bg-brand/5 px-4 py-3">
                  <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-brand-deep">
                    Note for {child.fullName.split(" ")[0]}
                  </p>
                  <p className="mt-1 whitespace-pre-line text-[0.875rem] leading-relaxed text-ink">
                    {detail.studentInstructions}
                  </p>
                </div>
              )}
            </div>
          </Panel>

          {(detail.attachments.length > 0 || detail.links.length > 0) && (
            <Panel title="Resources for this homework">
              <ul className="divide-y divide-line">
                {detail.attachments.map((file) => (
                  <li
                    key={file.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[0.875rem] font-medium text-ink">
                        {file.name}
                      </p>
                      <p className="text-[0.75rem] text-ink-muted">
                        {Math.max(1, Math.round(file.sizeBytes / 1024))} KB
                      </p>
                    </div>
                    <a
                      href={`/api/portal/files/${file.id}`}
                      className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
                    >
                      Open
                    </a>
                  </li>
                ))}
                {detail.links.map((link) => (
                  <li
                    key={`${link.kind}-${link.url}`}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"
                  >
                    <p className="text-[0.875rem] font-medium text-ink">{link.label}</p>
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
                    >
                      Open link
                    </a>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>

        <div className="space-y-5">
          <Panel title="Your submission">
            <div className="space-y-3 px-5 py-5">
              <dl className="space-y-2 text-[0.875rem]">
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-muted">Status</dt>
                  <dd className="font-medium text-ink">{detail.status}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-muted">Submitted</dt>
                  <dd className="font-medium text-ink">
                    {detail.submittedAt ? formatDateTime(detail.submittedAt) : "Not yet"}
                  </dd>
                </div>
              </dl>

              {detail.submissionNote && (
                <div className="rounded-xl bg-cream/70 px-3 py-2.5">
                  <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-ink-muted">
                    Your note
                  </p>
                  <p className="mt-1 whitespace-pre-line text-[0.8125rem] leading-relaxed text-ink">
                    {detail.submissionNote}
                  </p>
                </div>
              )}

              {detail.submissionFileId && (
                <a
                  href={`/api/portal/files/${detail.submissionFileId}`}
                  className="inline-flex text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
                >
                  View submitted file
                </a>
              )}

              {canSubmit ? (
                <form
                  action="/api/portal/homework/submit"
                  method="post"
                  encType="multipart/form-data"
                  className="space-y-3 border-t border-line pt-4"
                >
                  <input type="hidden" name="assignment_id" value={detail.id} />
                  <input type="hidden" name="return_to" value={returnTo} />
                  <label className="block">
                    <span className="text-[0.8125rem] font-semibold text-ink">
                      Note to your teacher
                    </span>
                    <textarea
                      name="note"
                      rows={3}
                      defaultValue={detail.submissionNote ?? ""}
                      placeholder="What did you practise? Anything you found difficult?"
                      className="mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2 text-[0.875rem] text-ink shadow-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[0.8125rem] font-semibold text-ink">
                      Attach a file (optional)
                    </span>
                    <input
                      type="file"
                      name="file"
                      accept=".pdf,.png,.jpg,.jpeg,.mp3,.m4a,.mp4,.webm"
                      className="mt-1.5 block w-full text-[0.8125rem] text-ink-muted file:mr-3 file:rounded-pill file:border-0 file:bg-brand/10 file:px-3 file:py-1.5 file:text-[0.75rem] file:font-semibold file:text-brand-deep"
                    />
                    <span className="mt-1 block text-[0.75rem] text-ink-muted">
                      PDF, photo, audio (MP3/M4A) or video (MP4/WebM), up to 50 MB.
                    </span>
                  </label>
                  <button
                    type="submit"
                    className="inline-flex w-full items-center justify-center rounded-pill bg-brand px-4 py-2.5 text-[0.875rem] font-semibold text-white transition-colors hover:bg-brand-deep"
                  >
                    {detail.status === "submitted" ? "Resubmit work" : "Submit homework"}
                  </button>
                </form>
              ) : (
                <p className="border-t border-line pt-4 text-[0.8125rem] leading-relaxed text-ink-muted">
                  {user.role === "parent"
                    ? "Parents can see submission status and teacher feedback. Work is submitted by the student."
                    : "Your teacher has reviewed this homework, so it is closed for resubmission."}
                </p>
              )}
            </div>
          </Panel>

          <Panel title="Teacher feedback">
            <div className="px-5 py-5">
              {detail.teacherComment ? (
                <>
                  <p className="whitespace-pre-line text-[0.875rem] leading-relaxed text-ink">
                    {detail.teacherComment}
                  </p>
                  {detail.reviewedAt && (
                    <p className="mt-2 text-[0.75rem] text-ink-muted">
                      Reviewed {formatDateTime(detail.reviewedAt)}
                    </p>
                  )}
                </>
              ) : (
                <p className="text-[0.8125rem] leading-relaxed text-ink-muted">
                  {detail.status === "submitted"
                    ? "Submitted — feedback will appear once your teacher reviews it."
                    : "Feedback appears here after your submission is reviewed."}
                </p>
              )}
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
