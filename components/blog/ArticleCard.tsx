import Image from "next/image";
import Link from "next/link";
import type { ArticleSummary } from "@/lib/blog";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/cn";

function DraftBadge({ className }: { className?: string }) {
  return (
    <Badge tone="outline" className={cn("bg-white/90 text-[0.6875rem]", className)}>
      Draft
    </Badge>
  );
}

export function ArticleCard({
  article,
  className,
}: {
  article: ArticleSummary;
  className?: string;
}) {
  return (
    <Card interactive className={cn("group flex h-full flex-col overflow-hidden", className)}>
      <div className="relative aspect-[16/10] overflow-hidden bg-peach/50">
        <Image
          src={article.cover.src}
          alt={article.cover.alt}
          fill
          sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />
        <span className="absolute left-3 top-3">
          <Badge tone="sun" className="bg-white/90 text-[0.6875rem]">
            {article.categoryName}
          </Badge>
        </span>
        {article.status !== "published" && (
          <span className="absolute right-3 top-3">
            <DraftBadge />
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="type-caption text-[0.8125rem]">
          {article.dateLabel} · {article.readMinutes} min read
        </p>
        <h3 className="type-h4 mt-2">
          <Link
            href={`/blog/${article.slug}`}
            className="rounded transition-colors hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep"
          >
            {article.title}
          </Link>
        </h3>
        <p className="mt-2 flex-1 text-[0.9375rem] leading-relaxed text-ink-muted">
          {article.description}
        </p>
        <Link
          href={`/blog/${article.slug}`}
          aria-label={`Read more: ${article.title}`}
          className="mt-4 inline-flex w-fit items-center gap-1.5 rounded text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 transition-colors hover:decoration-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep"
        >
          Read More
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
      </div>
    </Card>
  );
}

export function FeaturedArticleCard({ article }: { article: ArticleSummary }) {
  return (
    <article className="overflow-hidden rounded-card border border-line bg-white shadow-warm">
      <div className="grid lg:grid-cols-[1.05fr_0.95fr]">
        <div className="relative aspect-[16/11] overflow-hidden bg-peach/50 lg:aspect-auto lg:min-h-[22rem]">
          <Image
            src={article.cover.src}
            alt={article.cover.alt}
            fill
            priority
            sizes="(min-width: 1024px) 620px, 100vw"
            className="object-cover"
          />
          <span className="absolute left-4 top-4">
            <Badge tone="sun" className="bg-white/90">
              Featured article
            </Badge>
          </span>
        </div>

        <div className="flex flex-col justify-center p-6 md:p-9">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="orange">{article.categoryName}</Badge>
            {article.status !== "published" && <DraftBadge />}
          </div>

          <h2 className="type-h2 mt-4">
            <Link
              href={`/blog/${article.slug}`}
              className="rounded transition-colors hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep"
            >
              {article.title}
            </Link>
          </h2>

          <p className="type-body mt-3 text-ink-muted">{article.description}</p>

          <p className="type-caption mt-5">
            {article.dateLabel} · {article.readMinutes} min read
          </p>

          <Link
            href={`/blog/${article.slug}`}
            className="mt-6 inline-flex w-fit items-center gap-2 rounded text-[0.9375rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 transition-colors hover:decoration-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep"
          >
            Read the article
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
      </div>
    </article>
  );
}

export function PopularList({ articles }: { articles: ArticleSummary[] }) {
  return (
    <ol className="divide-y divide-line">
      {articles.map((article, index) => (
        <li key={article.slug} className="py-4 first:pt-0 last:pb-0">
          <Link
            href={`/blog/${article.slug}`}
            className="group flex gap-3 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep"
          >
            <span
              aria-hidden
              className="font-display text-[1.25rem] font-semibold leading-none text-brand/70"
            >
              {String(index + 1).padStart(2, "0")}
            </span>
            <span>
              <span className="block text-[0.9375rem] font-semibold leading-snug text-ink transition-colors group-hover:text-brand-deep">
                {article.title}
              </span>
              <span className="type-caption mt-1 block text-[0.75rem]">
                {article.categoryName}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
