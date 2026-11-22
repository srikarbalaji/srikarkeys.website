import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/site/PageShell";
import { ArticleBody } from "@/components/blog/ArticleBody";
import { ArticleCard } from "@/components/blog/ArticleCard";
import { ShareLinks } from "@/components/blog/ShareLinks";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Reveal } from "@/components/ui/Reveal";
import {
  articles,
  formatArticleDate,
  getArticle,
  getCategory,
  getRelatedArticles,
  toSummary,
} from "@/lib/blog";
import { siteUrl } from "@/lib/site";

type PageProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return articles.map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article) return { title: "Article not found · SriKeys Academy" };

  const isPublished = article.status === "published";
  const path = `/blog/${article.slug}`;

  return {
    title: `${article.seo.title} · SriKeys Academy`,
    description: article.seo.description,
    alternates: { canonical: path },
    openGraph: {
      title: article.seo.title,
      description: article.seo.description,
      type: "article",
      url: path,
      images: [{ url: article.cover.src, alt: article.cover.alt }],
      publishedTime: article.publishedAt,
      authors: [article.author],
      section: getCategory(article.category).name,
    },
    twitter: {
      card: "summary_large_image",
      title: article.seo.title,
      description: article.seo.description,
      images: [article.cover.src],
    },
    // Drafts stay out of search engines until the academy approves them.
    robots: isPublished ? undefined : { index: false, follow: true },
  };
}

export default async function ArticlePage({ params }: PageProps) {
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article) notFound();

  const category = getCategory(article.category);
  const related = getRelatedArticles(article).map(toSummary);
  const isPublished = article.status === "published";
  const dateLabel = formatArticleDate(article.publishedAt);

  return (
    <PageShell>
      <article>
        {/* Article header */}
        <header className="grain relative overflow-hidden border-b border-line bg-cream">
          <div
            aria-hidden
            className="sunburst pointer-events-none absolute -right-40 -top-56 h-[34rem] w-[34rem] rounded-full opacity-50"
          />
          <div className="container-page relative py-10 md:py-14">
            <nav aria-label="Breadcrumb" className="text-[0.8125rem] text-ink-muted">
              <ol className="flex flex-wrap items-center gap-2">
                <li>
                  <Link
                    href="/blog"
                    className="rounded transition-colors hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep"
                  >
                    Blog
                  </Link>
                </li>
                <li aria-hidden>/</li>
                <li>{category.name}</li>
              </ol>
            </nav>

            <div className="mt-6 flex flex-wrap items-center gap-2">
              <Badge tone="orange">{category.name}</Badge>
              {!isPublished && (
                <Badge tone="outline" className="bg-white/80">
                  Draft · sample content
                </Badge>
              )}
            </div>

            <h1 className="type-display-lg mt-4 max-w-4xl">{article.title}</h1>

            <p className="type-body-lg measure mt-5 text-ink-muted">
              {article.description}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.875rem] text-ink-muted">
              <span className="font-semibold text-ink">{article.author}</span>
              <span aria-hidden>·</span>
              <time dateTime={article.publishedAt}>{dateLabel}</time>
              <span aria-hidden>·</span>
              <span>{article.readMinutes} min read</span>
            </div>

            {!isPublished && (
              <div className="mt-6 flex max-w-3xl flex-col gap-2 rounded-2xl border border-line bg-sun-soft/55 p-4 sm:flex-row sm:items-center">
                <Badge tone="sun" className="w-fit flex-none">
                  Not published
                </Badge>
                <p className="text-[0.875rem] leading-relaxed text-ink">
                  This article is a draft prepared for review. It is excluded
                  from search engines and from the sitemap until the academy
                  approves it.
                </p>
              </div>
            )}
          </div>
        </header>

        {/* Cover */}
        <div className="bg-white">
          <div className="container-page -mt-px pt-8 md:pt-12">
            <figure className="overflow-hidden rounded-image border border-line bg-cream shadow-warm-sm">
              <Image
                src={article.cover.src}
                alt={article.cover.alt}
                width={1600}
                height={900}
                priority
                sizes="(min-width: 1200px) 1136px, 100vw"
                className="aspect-[16/9] w-full object-cover"
              />
            </figure>
            <p className="type-caption mt-2">
              {article.cover.alt} — illustrative image for this draft article.
            </p>
          </div>
        </div>

        {/* Body */}
        <div className="bg-white pb-16 pt-10 md:pb-24 md:pt-14">
          <div className="container-page grid gap-10 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-14">
            <div className="max-w-[68ch]">
              <ArticleBody blocks={article.content} />

              <div className="mt-12 border-t border-line pt-8">
                <Link
                  href="/blog"
                  className="inline-flex items-center gap-2 rounded text-[0.9375rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 transition-colors hover:decoration-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep"
                >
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
                    <path d="M16 10H4M9 5l-5 5 5 5" />
                  </svg>
                  Back to Blog
                </Link>
              </div>
            </div>

            <aside className="lg:sticky lg:top-28 lg:self-start">
              <Card className="p-6">
                <span
                  aria-hidden
                  className="grid h-10 w-10 place-items-center rounded-full bg-peach/60 text-brand-deep"
                >
                  <svg
                    viewBox="0 0 20 20"
                    className="h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M5 4h10M5 8h10M5 12h10M5 16h10" />
                    <circle cx="8" cy="12" r="1.4" fill="currentColor" stroke="none" />
                    <circle cx="13" cy="8" r="1.4" fill="currentColor" stroke="none" />
                  </svg>
                </span>
                <h2 className="type-h4 mt-3">About this article</h2>
                <dl className="mt-4 space-y-2.5 text-[0.875rem]">
                  <div className="flex justify-between gap-4">
                    <dt className="text-ink-muted">Category</dt>
                    <dd className="text-right font-medium text-ink">{category.name}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-ink-muted">Author</dt>
                    <dd className="text-right font-medium text-ink">{article.author}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-ink-muted">
                      {isPublished ? "Published" : "Draft date"}
                    </dt>
                    <dd className="text-right font-medium text-ink">{dateLabel}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-ink-muted">Reading time</dt>
                    <dd className="text-right font-medium text-ink">
                      {article.readMinutes} min
                    </dd>
                  </div>
                </dl>
              </Card>

              <Card className="mt-5 p-6">
                <ShareLinks title={article.title} />
              </Card>

              <Card tone="leaf" className="mt-5 p-6">
                <h2 className="type-h4">{category.name}</h2>
                <ul className="mt-3 space-y-2">
                  {category.topics.map((topic) => (
                    <li
                      key={topic}
                      className="flex gap-2 text-[0.8125rem] leading-snug text-ink-muted"
                    >
                      <span aria-hidden className="mt-1.5 h-1 w-1 flex-none rounded-full bg-sage" />
                      {topic}
                    </li>
                  ))}
                </ul>
              </Card>
            </aside>
          </div>
        </div>
      </article>

      {/* Related articles */}
      {related.length > 0 && (
        <section className="border-t border-line bg-cream py-16 md:py-20">
          <div className="container-page">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="type-label flex items-center gap-2 text-brand-deep">
                  <span aria-hidden className="inline-block h-px w-6 bg-brand-deep/50" />
                  Keep reading
                </p>
                <h2 className="type-h2 mt-3">Related articles</h2>
              </div>
              <Link
                href="/blog"
                className="rounded text-[0.9375rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 transition-colors hover:decoration-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep"
              >
                All articles →
              </Link>
            </div>

            <Reveal>
              <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {related.map((item) => (
                  <ArticleCard key={item.slug} article={item} />
                ))}
              </div>
            </Reveal>
          </div>
        </section>
      )}

      {isPublished && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "BlogPosting",
              headline: article.title,
              description: article.seo.description,
              image: `${siteUrl}${article.cover.src}`,
              datePublished: article.publishedAt,
              dateModified: article.publishedAt,
              author: { "@type": "Organization", name: article.author },
              publisher: { "@type": "Organization", name: "SriKeys Academy" },
              mainEntityOfPage: `${siteUrl}/blog/${article.slug}`,
              articleSection: category.name,
            }),
          }}
        />
      )}
    </PageShell>
  );
}
