import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageShell } from "@/components/site/PageShell";
import { BlogIndex } from "@/components/blog/BlogIndex";
import { Eyebrow } from "@/components/ui/Badge";
import { buttonClass } from "@/components/ui/Button";
import { enquiryHref } from "@/lib/site";
import {
  blogCategories,
  sortedArticles,
  toSummary,
} from "@/lib/blog";

export const metadata: Metadata = {
  title: "The SriKeys Journal · SriKeys Academy",
  description:
    "The SriKeys Journal — essays and practical guides on piano learning, music theory, music education, practice and performance at SriKeys Academy.",
  alternates: { canonical: "/blog" },
  openGraph: {
    title: "The SriKeys Journal · SriKeys Academy",
    description:
      "Explore the beautiful world of music through learning, creativity, practice and musical discovery.",
    type: "website",
    url: "/blog",
  },
};

const summaries = sortedArticles.map(toSummary);
const featured = summaries.find((article) => article.featured) ?? summaries[0];
const popular = [...summaries]
  .filter((article) => article.popularRank !== undefined)
  .sort((a, b) => (a.popularRank ?? 99) - (b.popularRank ?? 99))
  .slice(0, 5);

function BlogCta() {
  return (
    <section className="relative overflow-hidden bg-brand">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-32 -top-40 h-[34rem] w-[34rem] rounded-full bg-sun/25 blur-3xl"
      />
      <div className="container-page relative grid gap-8 py-20 md:py-24 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:gap-16">
        <div>
          <p className="type-label text-ink">Keep going</p>
          <h2 className="type-display-lg mt-3 text-ink">
            Keep Exploring the World of Music.
          </h2>
          <p className="type-body mt-4 max-w-xl text-ink">
            Every new musical idea brings you one step closer to becoming a
            better musician.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/courses" className={buttonClass("secondary", "lg")}>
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
            </Link>
            <Link href={enquiryHref} className={buttonClass("ghost", "lg")}>
              Enquire Now
            </Link>
          </div>
        </div>

        <div className="rounded-card border border-white/50 bg-white/95 p-6 shadow-warm md:p-8">
          <p className="type-label text-ink-muted">In the journal</p>
          <ul className="mt-4 space-y-2.5">
            {blogCategories.map((category) => (
              <li key={category.slug}>
                <Link
                  href="/blog"
                  className="rounded text-[0.9375rem] text-ink-muted transition-colors hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep"
                >
                  {category.name}
                </Link>
              </li>
            ))}
          </ul>
          <p className="type-caption mt-5">
            Questions about lessons? The academy replies to enquiries within one
            working day.
          </p>
        </div>
      </div>
    </section>
  );
}

export default function BlogPage() {
  return (
    <PageShell>
      {/* Journal hero */}
      <section className="grain relative overflow-hidden border-b border-line bg-cream">
        <div
          aria-hidden
          className="sunburst pointer-events-none absolute -right-40 -top-56 h-[38rem] w-[38rem] rounded-full opacity-60"
        />

        <div className="container-page relative grid items-center gap-12 py-14 md:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
          <div>
            <Eyebrow>Journal</Eyebrow>
            <h1 className="type-display-lg mt-4 max-w-3xl">The SriKeys Journal</h1>
            <p className="type-body-lg measure mt-5 text-ink-muted">
              Explore the beautiful world of music through learning, creativity,
              practice and musical discovery.
            </p>

            <ul className="mt-7 flex flex-wrap gap-2">
              {blogCategories.slice(0, 4).map((category) => (
                <li key={category.slug}>
                  <span className="inline-flex rounded-pill border border-line bg-white/80 px-3 py-1.5 text-[0.8125rem] font-medium text-ink-muted">
                    {category.name}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative mx-auto w-full max-w-[30rem]">
            <div
              aria-hidden
              className="sunburst pointer-events-none absolute -inset-10 rounded-full opacity-70"
            />

            <div aria-hidden className="absolute -left-3 top-6 z-10 hidden rounded-xl border border-line bg-white/95 px-4 py-3 text-brand-deep shadow-warm-sm sm:block">
              <svg width="92" height="32" viewBox="0 0 92 32" fill="none" stroke="currentColor">
                {[5, 10, 15, 20, 25].map((y) => (
                  <line
                    key={y}
                    x1="0"
                    y1={y}
                    x2="92"
                    y2={y}
                    strokeWidth="0.8"
                    opacity="0.5"
                  />
                ))}
                <ellipse cx="24" cy="20" rx="4" ry="3" fill="currentColor" stroke="none" />
                <path d="M28 20V6" strokeWidth="1.4" />
                <ellipse cx="64" cy="15" rx="4" ry="3" fill="currentColor" stroke="none" />
                <path d="M68 15V3" strokeWidth="1.4" />
              </svg>
            </div>

            <div className="relative overflow-hidden rounded-[28px] border border-line bg-white shadow-warm-lg">
              <Image
                src="/images/classical-piano.jpg"
                alt="A grand piano in a warm, sunlit room — the opening visual for the SriKeys Journal"
                width={1200}
                height={900}
                priority
                sizes="(min-width: 1024px) 460px, 92vw"
                className="aspect-[4/3] w-full object-cover"
              />
              <div className="absolute inset-x-4 bottom-4 rounded-2xl border border-line bg-white/95 p-4 shadow-warm backdrop-blur-sm">
                <p className="font-hand text-[1.375rem] leading-snug text-brand-deep">
                  Notes on learning, practice and performance.
                </p>
                <p className="type-caption mt-0.5">The SriKeys Journal</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <BlogIndex
        articles={summaries}
        featured={featured}
        popular={popular}
        categories={blogCategories}
      />

      <BlogCta />
    </PageShell>
  );
}
