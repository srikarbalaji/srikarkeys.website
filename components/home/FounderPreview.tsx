import { Eyebrow } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { FounderPortrait } from "./FounderPortrait";

/** Homepage preview of the founder — the full biography lives on /about. */
export function FounderPreview() {
  return (
    <section className="bg-white py-16 md:py-24">
      <div className="container-page grid items-center gap-10 lg:grid-cols-[0.75fr_1.25fr] lg:gap-16">
        <Reveal>
          <FounderPortrait />
        </Reveal>

        <Reveal delay={80}>
          <div>
            <Eyebrow>Meet the Founder</Eyebrow>
            <h2 className="type-h2 mt-3">Srikar Balaji</h2>
            <p className="mt-2 text-[0.9375rem] font-semibold text-brand-deep">
              Founder, SriKeys Academy
            </p>

            <p className="type-body-lg measure mt-5 text-ink">
              Srikar Balaji is the founder of SriKeys Academy, the academy built
              around personal attention, a structured curriculum and a lasting
              love of music.
            </p>
            <p className="type-body measure mt-3 text-ink-muted">
              His musical training, qualifications and teaching experience have
              not yet been supplied. The fuller biography will be added exactly as
              provided.
            </p>

            <ButtonLink href="/about#founder" variant="secondary" className="mt-7">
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
      </div>
    </section>
  );
}
