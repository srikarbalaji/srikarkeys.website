import { Card } from "@/components/ui/Card";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHead } from "./SectionHead";

const reasons = [
  {
    title: "Personalised learning",
    body: "Every plan is written for the student in front of us — pace, repertoire and goals included.",
    icon: (
      <>
        <circle cx="12" cy="12" r="8" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),
  },
  {
    title: "Structured musical education",
    body: "A sequenced curriculum, not a collection of random pieces. Each term builds on the last.",
    icon: (
      <>
        <path d="M12 3 3 8l9 5 9-5-9-5Z" />
        <path d="m3 13 9 5 9-5" />
      </>
    ),
  },
  {
    title: "Individual attention",
    body: "Small groups and one-to-one lessons mean every mistake is heard and every question answered.",
    icon: (
      <>
        <circle cx="12" cy="8" r="3.5" />
        <path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6" />
      </>
    ),
  },
  {
    title: "Performance development",
    body: "Studio classes and recitals turn practice into confident, expressive performance.",
    icon: (
      <>
        <path d="M9 18V6l10-2v12" />
        <circle cx="6.5" cy="18" r="2.5" />
        <circle cx="16.5" cy="16" r="2.5" />
      </>
    ),
  },
  {
    title: "Strong theoretical foundation",
    body: "Theory, aural skills and sight-reading are taught alongside the instrument, never as an afterthought.",
    icon: (
      <>
        <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5V5.5Z" />
        <path d="M8 7h8M8 11h6" />
      </>
    ),
  },
  {
    title: "Consistent progress monitoring",
    body: "Termly reviews, written feedback and clear next steps for the student and the family.",
    icon: (
      <>
        <path d="M4 19V5" />
        <path d="M4 19h16" />
        <path d="m7 15 4-5 3 3 4-6" />
      </>
    ),
  },
];

export function WhySection() {
  return (
    <section id="why" className="bg-peach/55 py-20 md:py-28">
      <div className="container-page">
        <SectionHead
          eyebrow="Why SriKeys"
          title="Teaching that pays attention to the individual."
          intro="Good music education is not louder, faster or more expensive. It is careful, consistent and built around the student."
        />

        <Reveal>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {reasons.map((reason) => (
              <Card key={reason.title} interactive className="p-6">
                <span
                  aria-hidden
                  className="grid h-11 w-11 place-items-center rounded-full bg-sun-soft text-brand-deep"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    {reason.icon}
                  </svg>
                </span>
                <h3 className="type-h4 mt-4">{reason.title}</h3>
                <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-muted">
                  {reason.body}
                </p>
              </Card>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
