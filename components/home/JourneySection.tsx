import Link from "next/link";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHead } from "./SectionHead";

const stages = [
  {
    stage: "Beginner",
    title: "First notes",
    body: "Posture, rhythm and reading begin together. The first real pieces arrive within weeks.",
  },
  {
    stage: "Grades 1–2",
    title: "Foundation",
    body: "Scales, sight-reading and simple theory become habits rather than hurdles.",
  },
  {
    stage: "Grades 3–4",
    title: "Developing musician",
    body: "Repertoire widens; students begin shaping phrases and performing from memory.",
  },
  {
    stage: "Grades 5–6",
    title: "Intermediate",
    body: "Harmony, style and practice discipline support longer works and ensemble playing.",
  },
  {
    stage: "Grades 7–8 & beyond",
    title: "Advanced",
    body: "Recital-level interpretation, exam readiness and a personal musical voice.",
  },
];

export function JourneySection() {
  return (
    <section id="journey" className="bg-white py-20 md:py-28">
      <div className="container-page">
        <SectionHead
          eyebrow="Learning Journey"
          title="From the first scale to the recital stage."
          intro="A clear pathway, not a guess. Students move through five stages, each with its own technical goals, repertoire and performance milestones."
        />

        <Reveal>
          <ol className="relative mt-12 grid gap-8 md:grid-cols-2 lg:grid-cols-5 lg:gap-6">
            <span
              aria-hidden
              className="absolute left-6 right-6 top-6 hidden h-px bg-line lg:block"
            />
            {stages.map((item, i) => (
              <li key={item.title} className="relative">
                <span className="relative grid h-12 w-12 place-items-center rounded-full border border-line bg-white font-display text-[1.0625rem] font-semibold text-brand-deep shadow-warm-sm">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <p className="type-label mt-4 text-brand-deep">{item.stage}</p>
                <h3 className="type-h4 mt-1">{item.title}</h3>
                <p className="mt-2 text-[0.9rem] leading-relaxed text-ink-muted">
                  {item.body}
                </p>
              </li>
            ))}
          </ol>
        </Reveal>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-card border border-line bg-cream/60 px-6 py-5">
          <p className="text-[0.9375rem] text-ink-muted">
            Every stage blends technique, theory, aural skills and performance —
            reviewed with the student and family each term.
          </p>
          <Link
            href="/about#approach"
            className="rounded text-[0.9375rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 transition-colors hover:decoration-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep"
          >
            How we teach →
          </Link>
        </div>
      </div>
    </section>
  );
}
