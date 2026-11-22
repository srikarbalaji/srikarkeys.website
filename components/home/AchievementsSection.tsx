import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHead } from "./SectionHead";

const placeholders = [
  {
    title: "Student performances",
    body: "Recital and studio-class highlights will be shared here, with photographs and programme notes.",
  },
  {
    title: "Examination results",
    body: "Graded practical and theory results will be listed here once they are confirmed and published.",
  },
  {
    title: "Musical milestones",
    body: "First performances, ensembles, competitions and other milestones will be celebrated here.",
  },
];

/** Student Corner page content. */
export function AchievementsSection() {
  return (
    <section id="achievements" className="scroll-mt-24 bg-leaf/45 py-16 md:py-24">
      <div className="container-page">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHead
            eyebrow="Student Corner"
            title="Performances, results and milestones."
            intro="A place to celebrate what students work for. Everything on this page is a clearly marked placeholder until real, verified content is supplied."
          />
          <Badge tone="outline" className="bg-white/80">
            Placeholder content
          </Badge>
        </div>

        <Reveal>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {placeholders.map((item) => (
              <Card key={item.title} className="flex h-full flex-col p-6">
                <Badge tone="outline">Placeholder</Badge>
                <h3 className="type-h4 mt-4">{item.title}</h3>
                <p className="mt-2 flex-1 text-[0.9375rem] leading-relaxed text-ink-muted">
                  {item.body}
                </p>
                <p className="type-caption mt-auto border-t border-line pt-4">
                  Details to be supplied
                </p>
              </Card>
            ))}
          </div>
        </Reveal>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-card border border-line bg-white/70 px-6 py-5">
          <p className="text-[0.9375rem] text-ink-muted">
            Looking for photographs from classes and recitals?
          </p>
          <Link
            href="/gallery"
            className="rounded text-[0.9375rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 transition-colors hover:decoration-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep"
          >
            Visit the gallery →
          </Link>
        </div>

        <p className="type-caption mt-8">
          Student names, results and photographs will be published only after
          permission is received. Nothing on this page has been invented.
        </p>
      </div>
    </section>
  );
}
