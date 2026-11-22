import Link from "next/link";
import type { ArticleSummary } from "@/lib/blog";
import { Badge } from "@/components/ui/Badge";
import { Reveal } from "@/components/ui/Reveal";
import { ArticleCard } from "./ArticleCard";

/** Small homepage window into the journal — three drafts, never full articles. */
export function BlogPreview({ articles }: { articles: ArticleSummary[] }) {
  return (
    <section id="journal" className="bg-white py-20 md:py-24">
      <div className="container-page">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="type-label flex items-center gap-2 text-brand-deep">
              <span aria-hidden className="inline-block h-px w-6 bg-brand-deep/50" />
              The Journal
            </p>
            <h2 className="type-h2 mt-3">Notes on learning, practice and performance.</h2>
            <p className="type-body mt-4 text-ink-muted">
              Short, practical writing on piano technique, music theory and
              musical life at the academy — with drafts open for review.
            </p>
          </div>
          <Link
            href="/blog"
            className="rounded text-[0.9375rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 transition-colors hover:decoration-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep"
          >
            Visit the journal →
          </Link>
        </div>

        <Reveal>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {articles.map((article) => (
              <ArticleCard key={article.slug} article={article} />
            ))}
          </div>
        </Reveal>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <Badge tone="outline">Draft previews</Badge>
          <p className="type-caption">
            Articles are opened for review before publication. Nothing is
            presented as published academy writing yet.
          </p>
        </div>
      </div>
    </section>
  );
}
