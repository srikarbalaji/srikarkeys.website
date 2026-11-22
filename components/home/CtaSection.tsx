import Link from "next/link";
import { academy, enquiry, enquiryHref } from "@/lib/site";
import { buttonClass } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";

const contactRows = [
  { label: "Email", value: academy.email, href: enquiry.mailto },
  { label: "Phone", value: academy.phone, href: enquiry.tel },
  { label: "Hours", value: academy.hours },
  { label: "Studio", value: academy.address },
];

export function CtaSection() {
  return (
    <section id="enquire" className="relative overflow-hidden bg-brand">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-32 -top-40 h-[34rem] w-[34rem] rounded-full bg-sun/25 blur-3xl"
      />

      <div className="container-page relative grid gap-10 py-20 md:py-24 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-16">
        <Reveal>
          <div>
            <p className="type-label text-ink">Enquiries open</p>
            <h2 className="type-display-lg mt-3 text-ink">
              Begin Your Musical Journey With SriKeys.
            </h2>
            <p className="type-body mt-4 max-w-xl text-ink">
              Tell us a little about the student and we will suggest the right
              course, teacher and starting point. No obligation, and no payment
              until a place is confirmed.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href={enquiryHref} className={buttonClass("secondary", "lg")}>
                Enquire Now
                <svg
                  aria-hidden
                  viewBox="0 0 20 20"
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M4 10h12M11 5l5 5-5 5" />
                </svg>
              </Link>
              <a href={enquiry.tel} className={buttonClass("ghost", "lg")}>
                Call the academy
              </a>
            </div>

            <p className="type-caption mt-6 text-ink">
              Prefer to write? Email {academy.email} with the student&apos;s age,
              experience and the course you have in mind.
            </p>
          </div>
        </Reveal>

        <Reveal delay={80}>
          <div className="rounded-card border border-white/50 bg-white/95 p-6 shadow-warm md:p-8">
            <p className="type-label text-ink-muted">Contact options</p>
            <dl className="mt-4 divide-y divide-line">
              {contactRows.map((row) => (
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
            <p className="type-caption mt-4">
              Contact details are placeholders pending confirmation from the
              academy.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
