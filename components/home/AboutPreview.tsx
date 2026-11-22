import Link from "next/link";
import { Eyebrow } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Reveal } from "@/components/ui/Reveal";

const philosophy = [
  {
    title: "Artistic development",
    body: "Tone, phrasing and interpretation, taught from the very first piece.",
  },
  {
    title: "Musical understanding",
    body: "Theory, aural skills and sight-reading woven into every lesson.",
  },
  {
    title: "Disciplined learning",
    body: "Clear weekly goals and a practice routine that makes progress last.",
  },
];

const examBoards = [
  {
    name: "Trinity College London",
    detail: "Graded music exams · London, UK",
  },
  {
    name: "ABRSM",
    detail: "Associated Board of the Royal Schools of Music",
  },
];

/** Homepage preview of the academy — the full story lives on /about. */
export function AboutPreview() {
  return (
    <section className="bg-cream py-16 md:py-24">
      <div className="container-page grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-16">
        <Reveal>
          <div>
            <Eyebrow>About SriKeys</Eyebrow>
            <h2 className="type-h2 mt-3">
              A music education that shapes the whole musician.
            </h2>
            <p className="type-body-lg measure mt-5 text-ink">
              SriKeys Academy is a music school for students who want more than a
              weekly hobby. Every programme is planned around the individual:
              secure technique, real musical understanding and the discipline
              that turns practice into progress.
            </p>
            <p className="type-body measure mt-3 text-ink-muted">
              Students learn to listen, ask questions and play with expression —
              guided by teachers who care about the person at the piano.
            </p>
            <ButtonLink href="/about" variant="secondary" className="mt-7">
              Read More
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
          </div>
        </Reveal>

        <Reveal delay={80}>
          <Card className="p-6 md:p-8">
            <p className="type-label text-brand-deep">Our teaching philosophy</p>
            <ul className="mt-5 divide-y divide-line">
              {philosophy.map((item, i) => (
                <li key={item.title} className="flex gap-4 py-4 first:pt-0 last:pb-0">
                  <span className="font-hand text-[1.5rem] leading-none text-brand">
                    0{i + 1}
                  </span>
                  <div>
                    <h3 className="type-h4">{item.title}</h3>
                    <p className="type-caption mt-1">{item.body}</p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="type-caption mt-5 border-t border-line pt-4">
              The full approach, our story and the founder&apos;s biography are on
              the About Us page.
            </p>
          </Card>
        </Reveal>
      </div>

      <div className="container-page mt-12 md:mt-16">
        <Reveal>
          <div className="rounded-card border border-line bg-white p-6 md:p-10">
            <div className="max-w-2xl">
              <Eyebrow>Examinations</Eyebrow>
              <h3 className="type-h3 mt-3">
                International Music Examination Pathways
              </h3>
              <p className="type-body mt-4 text-ink-muted">
                Graded music examinations give students a clear, internationally
                recognised structure to work towards. SriKeys Academy teaches
                with two of the most widely respected boards in mind.
              </p>
            </div>

            <ul className="mt-7 grid gap-4 sm:grid-cols-2 sm:gap-6">
              {examBoards.map((board) => (
                <li
                  key={board.name}
                  className="flex flex-col justify-center rounded-2xl border border-line bg-cream/70 px-5 py-6 text-center"
                >
                  <p className="font-display text-[1.25rem] leading-snug text-ink">
                    {board.name}
                  </p>
                  <p className="type-caption mt-1.5">{board.detail}</p>
                </li>
              ))}
            </ul>
            <p className="type-caption mt-3">
              Board names are shown as text for identification. Official logo
              artwork will be displayed once logo-use permission is confirmed.
            </p>

            <p className="type-body mt-6 text-ink-muted">
              SriKeys Academy supports students preparing for their music
              examinations — building the technique, repertoire, sight-reading,
              aural skills and theory that graded exams ask for, at a pace that
              suits each learner.
            </p>

            <Link
              href="/blog/understanding-music-examination-boards-trinity-college-london-abrsm"
              className="mt-6 inline-flex items-center gap-2 rounded text-[0.9375rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 transition-colors hover:decoration-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep"
            >
              Know more about these examination boards?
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
          </div>
        </Reveal>
      </div>
    </section>
  );
}
