"use client";

import { useState } from "react";
import { academy } from "@/lib/site";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";

const programmes = [
  "Piano",
  "Keyboard",
  "Western Classical Music",
  "Music Theory",
  "Music Examination Preparation",
  "Not sure yet",
];

export function EnquiryForm() {
  const [status, setStatus] = useState<"idle" | "opened">("idle");

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const phone = String(data.get("phone") ?? "").trim();
    const programme = String(data.get("programme") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();

    const subject = `Enquiry — ${programme}${name ? ` (${name})` : ""}`;
    const body = [
      `Name: ${name}`,
      `Email: ${email}`,
      phone ? `Phone: ${phone}` : "",
      `Programme of interest: ${programme}`,
      "",
      "About the student:",
      message,
    ]
      .filter(Boolean)
      .join("\n");

    window.location.href = `mailto:${academy.email}?subject=${encodeURIComponent(
      subject,
    )}&body=${encodeURIComponent(body)}`;
    setStatus("opened");
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Your name" htmlFor="enquiry-name" required>
          <Input
            id="enquiry-name"
            name="name"
            autoComplete="name"
            placeholder="e.g. Ananya Rao"
            required
          />
        </Field>
        <Field label="Email address" htmlFor="enquiry-email" required>
          <Input
            id="enquiry-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
          />
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Phone (optional)" htmlFor="enquiry-phone">
          <Input
            id="enquiry-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            placeholder="+91"
          />
        </Field>
        <Field label="Programme of interest" htmlFor="enquiry-programme">
          <Select id="enquiry-programme" name="programme" defaultValue="Not sure yet">
            {programmes.map((programme) => (
              <option key={programme} value={programme}>
                {programme}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <Field
        label="About the student"
        htmlFor="enquiry-message"
        hint="Age, experience and musical goals — anything that helps us suggest the right starting point."
        required
      >
        <Textarea
          id="enquiry-message"
          name="message"
          placeholder="She is 9 and has played for about a year…"
          required
        />
      </Field>

      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" size="lg">
          Send enquiry
        </Button>
        <p className="type-caption">
          This opens your email app with the details filled in.
        </p>
      </div>

      {status === "opened" && (
        <p
          role="status"
          className="rounded-input border border-line bg-cream/70 px-4 py-3 text-[0.875rem] text-ink"
        >
          Your email app should now be open with the enquiry. If it did not open,
          write to{" "}
          <a
            href={`mailto:${academy.email}`}
            className="font-semibold text-brand-deep underline underline-offset-4"
          >
            {academy.email}
          </a>
          .
        </p>
      )}
    </form>
  );
}
