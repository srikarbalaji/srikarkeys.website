"use client";

import { useState } from "react";
import { academy } from "@/lib/site";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import {
  ENQUIRY_COURSES,
  ENQUIRY_LIMITS,
  emptyEnquiry,
  validateEnquiry,
  type EnquiryCourse,
  type EnquiryDraft,
  type EnquiryErrors,
} from "@/lib/enquiry/validation";

type Status = "idle" | "submitting" | "success";

const fieldIds: Record<keyof EnquiryDraft, string> = {
  guardianName: "enquiry-guardian",
  studentName: "enquiry-student",
  email: "enquiry-email",
  phone: "enquiry-phone",
  studentAge: "enquiry-age",
  course: "enquiry-course",
  experience: "enquiry-experience",
  message: "enquiry-message",
};

function describedBy(field: keyof EnquiryDraft, error?: string) {
  return error ? `${fieldIds[field]}-error` : undefined;
}

export function EnquiryForm({
  initialCourse,
}: {
  /** Preselected programme, e.g. when a course card links here. */
  initialCourse?: EnquiryCourse;
}) {
  const [values, setValues] = useState<EnquiryDraft>(() =>
    initialCourse ? { ...emptyEnquiry, course: initialCourse } : emptyEnquiry,
  );
  const [errors, setErrors] = useState<EnquiryErrors>({});
  const [formError, setFormError] = useState<string>();
  const [status, setStatus] = useState<Status>("idle");
  const [reference, setReference] = useState<string>();
  // Honeypot: people never see it, bots tend to fill it in.
  const [website, setWebsite] = useState("");

  const submitting = status === "submitting";

  function update(field: keyof EnquiryDraft) {
    return (
      event: React.ChangeEvent<
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      >,
    ) => {
      const value = event.target.value;
      setValues((current) => ({ ...current, [field]: value }));
      setErrors((current) => {
        if (!current[field]) return current;
        const next = { ...current };
        delete next[field];
        return next;
      });
    };
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    // Same rules the API applies, run first so mistakes are caught instantly.
    const checked = validateEnquiry(values);
    if (!checked.ok) {
      setErrors(checked.errors);
      setFormError("Please check the highlighted fields and send again.");
      const first = Object.keys(checked.errors)[0] as keyof EnquiryDraft;
      const target = document.getElementById(fieldIds[first]);
      target?.focus();
      return;
    }

    setErrors({});
    setFormError(undefined);
    setStatus("submitting");

    try {
      const response = await fetch("/api/enquiry", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...checked.data, website }),
      });

      const payload = (await response.json().catch(() => null)) as
        | { ok?: boolean; message?: string; errors?: EnquiryErrors; id?: string }
        | null;

      if (response.ok && payload?.ok) {
        setReference(payload.id ? payload.id.slice(0, 8) : undefined);
        setStatus("success");
        return;
      }

      if (response.status === 422 && payload?.errors) {
        setErrors(payload.errors);
        setFormError(payload.message ?? "Please check the highlighted fields.");
        const first = Object.keys(payload.errors)[0] as keyof EnquiryDraft;
        document.getElementById(fieldIds[first])?.focus();
      } else if (response.status === 429) {
        setFormError(
          payload?.message ??
            `Too many enquiries have been sent just now. Please wait a few minutes, or email ${academy.email}.`,
        );
      } else {
        setFormError(
          payload?.message ??
            `We could not send your enquiry just now. Please try again, or email ${academy.email}.`,
        );
      }
      setStatus("idle");
    } catch {
      setFormError(
        `We could not reach the academy just now. Check your connection and try again, or email ${academy.email}.`,
      );
      setStatus("idle");
    }
  }

  function startAnother() {
    setValues(
      initialCourse ? { ...emptyEnquiry, course: initialCourse } : emptyEnquiry,
    );
    setErrors({});
    setFormError(undefined);
    setReference(undefined);
    setStatus("idle");
  }

  if (status === "success") {
    return (
      <div role="status" className="rounded-card border border-line bg-leaf/45 p-6">
        <h3 className="type-h3">Thank you — your enquiry is with us.</h3>
        <p className="type-body mt-2 text-ink-muted">
          We have your details and will reply within one working day to suggest a
          programme, teacher and starting point.
          {reference ? (
            <>
              {" "}
              Your reference is{" "}
              <span className="font-semibold text-ink">{reference}</span>.
            </>
          ) : null}
        </p>
        <p className="type-caption mt-3">
          If you do not hear from us, write to {academy.email} and quote your
          reference.
        </p>
        <Button
          type="button"
          variant="secondary"
          className="mt-5"
          onClick={startAnother}
        >
          Send another enquiry
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {formError && (
        <div
          role="alert"
          className="rounded-input border border-brand/40 bg-brand/10 px-4 py-3 text-[0.875rem] leading-relaxed text-brand-deep"
        >
          {formError}
        </div>
      )}

      {values.course && (
        <p className="type-caption flex flex-wrap items-center gap-2">
          Enquiring about
          <span className="rounded-pill border border-line bg-peach/40 px-3 py-1 font-semibold text-ink">
            {values.course}
          </span>
        </p>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          label="Parent / guardian name"
          htmlFor={fieldIds.guardianName}
          error={errors.guardianName}
          required
        >
          <Input
            id={fieldIds.guardianName}
            name="guardianName"
            autoComplete="name"
            placeholder="e.g. Priya Sharma"
            value={values.guardianName}
            onChange={update("guardianName")}
            disabled={submitting}
            aria-required
            aria-invalid={Boolean(errors.guardianName)}
            aria-describedby={describedBy("guardianName", errors.guardianName)}
          />
        </Field>

        <Field
          label="Student name"
          htmlFor={fieldIds.studentName}
          error={errors.studentName}
          required
        >
          <Input
            id={fieldIds.studentName}
            name="studentName"
            autoComplete="off"
            placeholder="e.g. Ananya Rao"
            value={values.studentName}
            onChange={update("studentName")}
            disabled={submitting}
            aria-required
            aria-invalid={Boolean(errors.studentName)}
            aria-describedby={describedBy("studentName", errors.studentName)}
          />
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          label="Email address"
          htmlFor={fieldIds.email}
          error={errors.email}
          required
        >
          <Input
            id={fieldIds.email}
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={values.email}
            onChange={update("email")}
            disabled={submitting}
            aria-required
            aria-invalid={Boolean(errors.email)}
            aria-describedby={describedBy("email", errors.email)}
          />
        </Field>

        <Field
          label="Phone number"
          htmlFor={fieldIds.phone}
          hint="Indian mobile, or include the country code."
          error={errors.phone}
          required
        >
          <Input
            id={fieldIds.phone}
            name="phone"
            type="tel"
            autoComplete="tel"
            placeholder="+91 98765 43210"
            value={values.phone}
            onChange={update("phone")}
            disabled={submitting}
            aria-required
            aria-invalid={Boolean(errors.phone)}
            aria-describedby={describedBy("phone", errors.phone)}
          />
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          label="Student age"
          htmlFor={fieldIds.studentAge}
          error={errors.studentAge}
          required
        >
          <Input
            id={fieldIds.studentAge}
            name="studentAge"
            type="number"
            inputMode="numeric"
            min={3}
            max={99}
            step={1}
            placeholder="e.g. 9"
            value={values.studentAge}
            onChange={update("studentAge")}
            disabled={submitting}
            aria-required
            aria-invalid={Boolean(errors.studentAge)}
            aria-describedby={describedBy("studentAge", errors.studentAge)}
          />
        </Field>

        <Field
          label="Course of interest"
          htmlFor={fieldIds.course}
          error={errors.course}
          required
        >
          <Select
            id={fieldIds.course}
            name="course"
            value={values.course}
            onChange={update("course")}
            disabled={submitting}
            aria-required
            aria-invalid={Boolean(errors.course)}
            aria-describedby={describedBy("course", errors.course)}
          >
            <option value="">Select a programme</option>
            {ENQUIRY_COURSES.map((course) => (
              <option key={course} value={course}>
                {course}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <Field
        label="Previous musical experience"
        htmlFor={fieldIds.experience}
        hint="Optional — lessons, instruments or exam grades the student already has."
        error={errors.experience}
      >
        <Input
          id={fieldIds.experience}
          name="experience"
          placeholder="e.g. One year of keyboard lessons, or none at all"
          maxLength={ENQUIRY_LIMITS.experience}
          value={values.experience}
          onChange={update("experience")}
          disabled={submitting}
          aria-invalid={Boolean(errors.experience)}
          aria-describedby={
            errors.experience
              ? describedBy("experience", errors.experience)
              : `${fieldIds.experience}-hint`
          }
        />
      </Field>

      <Field
        label="Additional message"
        htmlFor={fieldIds.message}
        hint="Optional — goals, preferred lesson times or anything else we should know."
        error={errors.message}
      >
        <Textarea
          id={fieldIds.message}
          name="message"
          placeholder="She is 9 and would like to learn to play her favourite songs…"
          rows={5}
          maxLength={ENQUIRY_LIMITS.message}
          value={values.message}
          onChange={update("message")}
          disabled={submitting}
          aria-invalid={Boolean(errors.message)}
          aria-describedby={
            errors.message
              ? describedBy("message", errors.message)
              : `${fieldIds.message}-hint`
          }
        />
      </Field>

      {/* Honeypot — hidden from people and from assistive technology. */}
      <div aria-hidden className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden">
        <label htmlFor="enquiry-website">Website</label>
        <input
          id="enquiry-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(event) => setWebsite(event.target.value)}
        />
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" size="lg" disabled={submitting} aria-busy={submitting}>
          {submitting ? "Sending…" : "Send enquiry"}
        </Button>
        <p className="type-caption">
          We use these details only to answer your enquiry. They are never
          published and are not shared with anyone else.
        </p>
      </div>
    </form>
  );
}
