import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/cn";

export function CourseCard({
  title,
  level,
  format,
  duration,
  blurb,
  details,
  highlights,
  image,
  learnMoreHref,
  tone = "peach",
}: {
  title: string;
  level: string;
  format: string;
  duration: string;
  blurb: string;
  /** Optional further description paragraphs, shown after the blurb. */
  details?: string[];
  highlights: string[];
  image?: string;
  learnMoreHref?: string;
  tone?: "peach" | "leaf" | "sun";
}) {
  const washes = {
    peach: "from-peach/70 to-cream",
    leaf: "from-leaf/80 to-cream",
    sun: "from-sun-soft/70 to-cream",
  } as const;

  return (
    <Card interactive className="group flex flex-col overflow-hidden">
      <div className={cn("relative aspect-[16/10] overflow-hidden bg-gradient-to-br", washes[tone])}>
        {image ? (
          <Image
            src={image}
            alt={`${title} lessons at SriKeys Academy`}
            fill
            sizes="(min-width: 1024px) 380px, 100vw"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <span aria-hidden className="absolute inset-0 grid place-items-center text-[3.5rem] opacity-40">
            ♫
          </span>
        )}
        <span className="absolute left-4 top-4">
          <Badge tone="sun">{level}</Badge>
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="type-h3">{title}</h3>
        <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-muted">{blurb}</p>
        {details?.map((paragraph) => (
          <p key={paragraph} className="mt-2 text-[0.9375rem] leading-relaxed text-ink-muted">
            {paragraph}
          </p>
        ))}

        <ul className="mt-4 space-y-1.5">
          {highlights.map((item) => (
            <li key={item} className="flex items-start gap-2 text-[0.875rem] text-ink-muted">
              <svg
                aria-hidden
                viewBox="0 0 20 20"
                className="mt-1 h-3.5 w-3.5 flex-none text-sage"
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

        <div className="mt-auto">
          <div className="flex items-center justify-between gap-3 border-t border-line pt-4 text-[0.8125rem] text-ink-muted">
            <span>{format}</span>
            <span className="text-right">{duration}</span>
          </div>
          {learnMoreHref && (
            <Link
              href={learnMoreHref}
              aria-label={`Learn more about ${title}`}
              className="mt-3 inline-flex items-center gap-1.5 rounded text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 transition-colors hover:decoration-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep"
            >
              Learn more
              <svg
                aria-hidden
                viewBox="0 0 20 20"
                className="h-3.5 w-3.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4 10h12M11 5l5 5-5 5" />
              </svg>
            </Link>
          )}
        </div>
      </div>
    </Card>
  );
}

export function FacultyCard({
  name,
  role,
  credentials,
  instruments,
  image,
}: {
  name: string;
  role: string;
  credentials: string;
  instruments: string[];
  image: string;
}) {
  return (
    <Card interactive className="group overflow-hidden p-3">
      <div className="relative aspect-[4/5] overflow-hidden rounded-[14px] bg-peach/60">
        <Image
          src={image}
          alt={`${name}, ${role}`}
          fill
          sizes="(min-width: 1024px) 320px, 60vw"
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
      </div>
      <div className="px-2 pb-2 pt-4">
        <h3 className="type-h4">{name}</h3>
        <p className="mt-1 text-[0.8125rem] font-semibold text-brand-deep">{role}</p>
        <p className="type-caption mt-1">{credentials}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {instruments.map((item) => (
            <Badge key={item} tone="outline" className="text-[0.6875rem]">
              {item}
            </Badge>
          ))}
        </div>
      </div>
    </Card>
  );
}

export function TestimonialCard({
  quote,
  name,
  relationship,
  location,
  featured = false,
  sample = false,
}: {
  quote: string;
  name: string;
  relationship: string;
  location: string;
  featured?: boolean;
  sample?: boolean;
}) {
  if (featured) {
    return (
      <figure className="relative overflow-hidden rounded-card border border-line bg-white p-8 shadow-warm md:p-12">
        <span
          aria-hidden
          className="absolute -top-4 right-6 font-display text-[9rem] leading-none text-peach/70"
        >
          ”
        </span>
        <div className="relative">
          {sample ? (
            <Badge tone="outline">Placeholder testimonial</Badge>
          ) : (
            <div className="flex gap-1 text-brand" aria-label="Five out of five">
              {Array.from({ length: 5 }).map((_, i) => (
                <svg key={i} viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden>
                  <path d="M10 1.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L10 14.9 4.8 17.6l1-5.8L1.5 7.7l5.9-.9L10 1.5z" />
                </svg>
              ))}
            </div>
          )}
          <blockquote className="mt-5 font-display text-[clamp(1.25rem,2.4vw,1.75rem)] leading-[1.45] text-ink">
            “{quote}”
          </blockquote>
          <figcaption className="mt-6 text-[0.9375rem]">
            <span className="font-semibold text-ink">{name}</span>
            <span className="text-ink-muted">
              {" "}· {relationship} · {location}
            </span>
          </figcaption>
        </div>
      </figure>
    );
  }

  return (
    <Card interactive className="flex h-full flex-col p-6">
      {sample ? (
        <Badge tone="outline">Placeholder testimonial</Badge>
      ) : (
        <div className="flex gap-1 text-brand" aria-hidden>
          {Array.from({ length: 5 }).map((_, i) => (
            <svg key={i} viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="currentColor">
              <path d="M10 1.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L10 14.9 4.8 17.6l1-5.8L1.5 7.7l5.9-.9L10 1.5z" />
            </svg>
          ))}
        </div>
      )}
      <blockquote className="mt-4 flex-1 text-[0.9375rem] leading-relaxed text-ink-muted">
        “{quote}”
      </blockquote>
      <figcaption className="mt-5 border-t border-line pt-4 text-[0.8125rem]">
        <span className="font-semibold text-ink">{name}</span>
        <span className="block text-ink-muted">
          {relationship} · {location}
        </span>
      </figcaption>
    </Card>
  );
}
