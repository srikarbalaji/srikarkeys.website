import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Reveal } from "@/components/ui/Reveal";
import { TestimonialCard } from "@/components/cards/Cards";
import { SectionHead } from "./SectionHead";

const placeholders = [
  {
    quote:
      "This space is reserved for a parent's account of their child's first term — progress, practice habits and growing confidence at the piano.",
    relationship: "Parent of a beginner student",
  },
  {
    quote:
      "This space is reserved for an adult learner describing their lessons, repertoire and the confidence to play for others.",
    relationship: "Adult learner",
  },
  {
    quote:
      "This space is reserved for a family's experience of teaching quality, communication and progress reviews.",
    relationship: "Parent of a continuing student",
  },
];

export function TestimonialsSection() {
  return (
    <section id="testimonials" className="bg-cream py-20 md:py-28">
      <div className="container-page">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHead
            eyebrow="Testimonials"
            title="What parents and students say."
            intro="Genuine feedback from parents and students will appear here. Until then, these cards are placeholders — not quotes, names or ratings."
          />
          <Badge tone="outline" className="bg-white/80">
            Placeholder content
          </Badge>
        </div>

        <Reveal>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {placeholders.map((item) => (
              <TestimonialCard
                key={item.relationship}
                sample
                quote={item.quote}
                name="Name to be supplied"
                relationship={item.relationship}
                location="Location to be supplied"
              />
            ))}
          </div>
        </Reveal>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <p className="type-caption">
            Testimonials will be published only with permission, and will replace
            these placeholders in full.
          </p>
          <Link
            href="/student-corner"
            className="rounded text-[0.9375rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 transition-colors hover:decoration-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep"
          >
            Visit Student Corner →
          </Link>
        </div>
      </div>
    </section>
  );
}
