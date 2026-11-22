import { Eyebrow } from "@/components/ui/Badge";
import { Reveal } from "@/components/ui/Reveal";

const pillars = [
  {
    title: "Artistic development",
    body: "Tone, phrasing and interpretation are taught from the very first piece — not saved for advanced students.",
  },
  {
    title: "Musical understanding",
    body: "Theory, aural skills and sight-reading are woven into every lesson, so playing is never just imitation.",
  },
  {
    title: "Disciplined learning",
    body: "A realistic practice routine and clear weekly goals build the habits that make progress last.",
  },
];

export function AboutSection() {
  return (
    <section id="about" className="bg-cream py-20 md:py-28">
      <div className="container-page grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        <Reveal>
          <div>
            <Eyebrow>About SriKeys</Eyebrow>
            <h2 className="type-h2 mt-3">
              A music education that shapes the whole musician.
            </h2>
            <a
              href="#founder"
              className="mt-6 inline-flex items-center gap-2 rounded text-[0.9375rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 transition-colors hover:decoration-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep"
            >
              Read our story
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
            </a>
          </div>
        </Reveal>

        <Reveal delay={80}>
          <div>
            <p className="type-body-lg text-ink">
              SriKeys Academy is a music school for students who want more than a
              weekly hobby. Every programme is planned around the individual:
              secure technique, real musical understanding and the discipline that
              turns practice into progress.
            </p>
            <p className="type-body mt-4 text-ink-muted">
              Students are encouraged to ask questions, play with expression and
              perform — because understanding is what makes music last. Lessons
              are taught by qualified musicians who care about the person at the
              piano as much as the notes in front of them.
            </p>

            <div id="approach" className="mt-9 grid scroll-mt-24 gap-6 sm:grid-cols-3">
              {pillars.map((pillar, i) => (
                <div key={pillar.title} className="border-t border-line pt-4">
                  <p className="font-hand text-[1.5rem] leading-none text-brand-deep">
                    0{i + 1}
                  </p>
                  <h3 className="type-h4 mt-2">{pillar.title}</h3>
                  <p className="type-caption mt-2">{pillar.body}</p>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
