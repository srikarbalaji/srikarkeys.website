import Image from "next/image";
import { Badge, Eyebrow } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { enquiryHref } from "@/lib/site";

const trust = [
  "One-to-one and small-group lessons",
  "A graded pathway from beginner to advanced",
  "Regular performance and feedback",
];

export function Hero() {
  return (
    <section id="top" className="grain relative overflow-hidden bg-white">
      {/* Warm glow behind the artwork, echoing the logo's sunburst */}
      <div
        aria-hidden
        className="sunburst pointer-events-none absolute -right-48 -top-64 h-[46rem] w-[46rem] rounded-full opacity-70"
      />

      <div className="container-page relative grid items-center gap-14 pb-16 pt-10 md:pb-20 md:pt-14 lg:grid-cols-[1.02fr_0.98fr] lg:gap-16 lg:pb-24 lg:pt-20">
        <div className="max-w-[39rem]">
          <Eyebrow>Piano · Keyboard · Music Theory</Eyebrow>

          <h1 className="type-display-xl mt-5">
            Where Music Becomes a{" "}
            <span className="text-brand">Lifelong Journey.</span>
          </h1>

          <p className="type-body-lg measure mt-6 text-ink">
            SriKeys Academy teaches piano, keyboard and music theory with the care
            of a studio and the structure of a real curriculum. Technique,
            listening and performance grow together — from the very first note to
            graded exams and beyond.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <ButtonLink href="/courses" size="lg">
              Explore Courses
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
            </ButtonLink>
            <ButtonLink href={enquiryHref} variant="secondary" size="lg">
              Enquire Now
            </ButtonLink>
          </div>

          <ul className="mt-9 flex flex-wrap gap-x-6 gap-y-2">
            {trust.map((item) => (
              <li key={item} className="flex items-center gap-2 text-[0.8125rem] text-ink-muted">
                <svg
                  aria-hidden
                  viewBox="0 0 20 20"
                  className="h-4 w-4 flex-none text-sage"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                >
                  <path d="m4 10.5 4 4 8-9" />
                </svg>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative mx-auto w-full max-w-[32rem] lg:max-w-none">
          <div className="relative overflow-hidden rounded-[28px] border border-line bg-cream shadow-warm-lg">
            <Image
              src="/images/piano-hands.jpg"
              alt="Hands playing a grand piano in warm afternoon light"
              width={1184}
              height={880}
              priority
              sizes="(min-width: 1024px) 540px, 92vw"
              className="aspect-[4/3] w-full object-cover"
            />
            <div className="absolute inset-x-4 bottom-4 rounded-2xl border border-line bg-white/95 p-4 shadow-warm backdrop-blur-sm sm:inset-x-5 sm:bottom-5">
              <p className="font-hand text-[1.375rem] leading-snug text-brand-deep">
                Where every learner finds their note.
              </p>
              <p className="type-caption mt-0.5">The SriKeys promise</p>
            </div>
          </div>

          <Badge tone="sun" className="absolute right-4 top-4 shadow-warm-sm">
            Now accepting enquiries
          </Badge>
        </div>
      </div>
    </section>
  );
}
