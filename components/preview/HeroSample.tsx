import Image from "next/image";
import { Badge, Eyebrow } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";

const trust = [
  "Trinity & ABRSM pathways",
  "1-to-1 and small group",
  "Online, worldwide",
];

export function HeroSample() {
  return (
    <section className="grain relative overflow-hidden bg-white">
      {/* Warm glow behind the artwork */}
      <div
        aria-hidden
        className="sunburst pointer-events-none absolute -right-40 top-[-14rem] h-[44rem] w-[44rem] rounded-full opacity-80"
      />

      <div className="container-page relative grid items-center gap-12 py-14 md:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-24">
        <div>
          <Eyebrow>Piano · Keyboard · Music Theory</Eyebrow>

          <h1 className="type-display-xl mt-5">
            Where every learner finds their{" "}
            <span className="relative inline-block text-brand">
              note
              <svg
                aria-hidden
                viewBox="0 0 200 12"
                className="absolute -bottom-2 left-0 h-3 w-full text-sun"
                preserveAspectRatio="none"
                fill="none"
                stroke="currentColor"
                strokeWidth="4"
                strokeLinecap="round"
              >
                <path d="M3 8c40-5 90-6 194-3" />
              </svg>
            </span>
            .
          </h1>

          <p className="type-body-lg measure mt-6 text-ink-muted">
            Structured, joyful music education for children and adults. Learn with
            qualified mentors, a clear pathway and regular performance
            opportunities — from your very first scale to your grade exam.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <ButtonLink href="#" size="lg">
              Book a Free Trial
              <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M4 10h12M11 5l5 5-5 5" />
              </svg>
            </ButtonLink>
            <ButtonLink href="#" variant="secondary" size="lg">
              Explore Courses
            </ButtonLink>
          </div>

          <ul className="mt-9 flex flex-wrap gap-x-6 gap-y-2">
            {trust.map((item) => (
              <li key={item} className="flex items-center gap-2 text-[0.8125rem] text-ink-muted">
                <svg aria-hidden viewBox="0 0 20 20" className="h-4 w-4 text-sage" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                  <path d="m4 10.5 4 4 8-9" />
                </svg>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative mx-auto w-full max-w-[30rem]">
          <div className="relative overflow-hidden rounded-[28px] border border-line bg-cream shadow-warm-lg">
            <Image
              src="/images/piano-hands.jpg"
              alt="A student's hands playing a grand piano in warm afternoon light"
              width={1184}
              height={880}
              priority
              sizes="(min-width: 1024px) 480px, 90vw"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>

          <div className="absolute -left-4 bottom-6 flex items-center gap-3 rounded-2xl border border-line bg-white/95 p-3 pr-5 shadow-warm backdrop-blur-sm md:-left-8">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-sun-soft text-brand-deep" aria-hidden>
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M9 18V6l10-2v12" />
                <circle cx="6.5" cy="18" r="2.5" />
                <circle cx="16.5" cy="16" r="2.5" />
              </svg>
            </span>
            <div>
              <p className="font-display text-[1.0625rem] font-semibold leading-tight text-ink">
                First lesson free
              </p>
              <p className="type-caption">30 minutes · no instrument needed</p>
            </div>
          </div>

          <div className="absolute -right-2 top-5 md:-right-6">
            <Badge tone="sun" className="shadow-warm-sm">
              ★ 94% exam distinction rate
            </Badge>
          </div>
        </div>
      </div>
    </section>
  );
}
