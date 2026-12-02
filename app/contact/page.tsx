import type { Metadata } from "next";
import { PageShell } from "@/components/site/PageShell";
import { PageHead } from "@/components/site/PageHead";
import { Card } from "@/components/ui/Card";
import { Reveal } from "@/components/ui/Reveal";
import { EnquiryForm } from "@/components/contact/EnquiryForm";
import { asEnquiryCourse } from "@/lib/enquiry/validation";
import { academy, enquiry } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact · SriKeys Academy",
  description:
    "Enquire about piano, keyboard and music theory lessons at SriKeys Academy — email, call or send an enquiry and we will reply within one working day.",
};

const details = [
  { label: "Email", value: academy.email, href: enquiry.mailto },
  { label: "Phone", value: academy.phone, href: enquiry.tel },
  { label: "WhatsApp", value: academy.phone, href: enquiry.whatsapp },
  { label: "Lesson hours", value: academy.hours },
  { label: "Studio", value: academy.address },
];

const nextSteps = [
  "We read your enquiry and match it to the right programme and teacher.",
  "We reply within one working day to suggest a course and a starting point.",
  "If it suits, we confirm a place and arrange the first lesson.",
];

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ course?: string | string[] }>;
}) {
  // Course cards link here with ?course=<programme>#enquiry. Only an exact
  // programme name preselects the form; anything else is ignored.
  const params = await searchParams;
  const requested = Array.isArray(params.course)
    ? params.course[0]
    : params.course;
  const initialCourse = asEnquiryCourse(requested);

  return (
    <PageShell>
      <PageHead
        eyebrow="Contact"
        title="Let's talk about music."
        intro="Tell us a little about the student and we will suggest the right course, teacher and starting point. No obligation, and no payment until a place is confirmed."
      />

      <section className="bg-cream py-16 md:py-24">
        <div className="container-page grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-start lg:gap-8">
          <Reveal>
            <div id="enquiry" className="scroll-mt-28">
              <Card className="p-6 md:p-8">
                <h2 className="type-h2">Send an enquiry</h2>
                <p className="type-body mt-3 text-ink-muted">
                  Share the student&apos;s age, experience and what they would
                  like to learn. We will reply with a recommendation.
                </p>
                <div className="mt-7">
                  <EnquiryForm initialCourse={initialCourse} />
                </div>
              </Card>
            </div>
          </Reveal>

          <Reveal delay={80}>
            <div className="space-y-6">
              <Card className="p-6 md:p-8">
                <h2 className="type-h3">Academy contact details</h2>
                <dl className="mt-5 divide-y divide-line">
                  {details.map((row) => (
                    <div
                      key={row.label}
                      className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
                    >
                      <dt className="text-[0.8125rem] font-semibold text-ink">
                        {row.label}
                      </dt>
                      <dd className="text-[0.9375rem] text-ink-muted sm:text-right">
                        {row.href ? (
                          <a
                            href={row.href}
                            className="rounded transition-colors hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep"
                          >
                            {row.value}
                          </a>
                        ) : (
                          row.value
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
              </Card>

              <Card tone="leaf" className="p-6 md:p-8">
                <h2 className="type-h3">What happens next</h2>
                <ol className="mt-4 space-y-3">
                  {nextSteps.map((step, i) => (
                    <li key={step} className="flex gap-3 text-[0.9375rem] text-ink-muted">
                      <span className="mt-0.5 grid h-6 w-6 flex-none place-items-center rounded-full border border-line bg-white font-display text-[0.75rem] font-semibold text-brand-deep">
                        {i + 1}
                      </span>
                      {step}
                    </li>
                  ))}
                </ol>
              </Card>
            </div>
          </Reveal>
        </div>
      </section>
    </PageShell>
  );
}
