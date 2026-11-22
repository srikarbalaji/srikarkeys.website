"use client";

import { useMemo, useState } from "react";
import type { ArticleSummary, BlogCategory } from "@/lib/blog";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/cn";
import {
  ArticleCard,
  FeaturedArticleCard,
  PopularList,
} from "./ArticleCard";

const allFilters = "all" as const;
type Filter = typeof allFilters | string;

/** Journal index: featured article, category filters, search and popular rail. */
export function BlogIndex({
  articles,
  featured,
  popular,
  categories,
}: {
  articles: ArticleSummary[];
  featured?: ArticleSummary;
  popular: ArticleSummary[];
  categories: BlogCategory[];
}) {
  const [filter, setFilter] = useState<Filter>(allFilters);
  const [query, setQuery] = useState("");

  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    categories.forEach((category) => {
      map[category.slug] = articles.filter(
        (article) => article.category === category.slug,
      ).length;
    });
    return map;
  }, [articles, categories]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return articles.filter((article) => {
      const matchesCategory =
        filter === allFilters || article.category === filter;
      if (!matchesCategory) return false;
      if (!term) return true;
      return [article.title, article.description, article.categoryName]
        .join(" ")
        .toLowerCase()
        .includes(term);
    });
  }, [articles, filter, query]);

  const activeCategory =
    filter === allFilters
      ? undefined
      : categories.find((category) => category.slug === filter);

  const hasFilters = filter !== allFilters || query.trim().length > 0;

  /** The featured article sits above the grid, so hide it from the default list. */
  const displayed = useMemo(
    () =>
      hasFilters
        ? filtered
        : filtered.filter((article) => article.slug !== featured?.slug),
    [filtered, hasFilters, featured?.slug],
  );

  return (
    <section className="bg-white py-14 md:py-20">
      <div className="container-page">
        {/* Draft notice — honest about the state of every article */}
        <div className="flex flex-col gap-3 rounded-card border border-line bg-sun-soft/45 p-5 sm:flex-row sm:items-center md:p-6">
          <Badge tone="sun" className="w-fit flex-none">
            Draft preview
          </Badge>
          <p className="text-[0.9375rem] leading-relaxed text-ink">
            Every article in the journal is a clearly labelled draft written as
            sample content. Nothing here is published under the SriKeys Academy
            name until it has been reviewed and approved.
          </p>
        </div>

        {/* Featured article */}
        {featured && (
          <div className="mt-10">
            <FeaturedArticleCard article={featured} />
          </div>
        )}

        <div className="mt-12 grid gap-10 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-12">
          <div>
            {/* Filters and search */}
            <div id="latest-articles" className="scroll-mt-24 border-b border-line pb-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="type-h2">Latest articles</h2>
                <p role="status" className="type-caption">
                  {displayed.length} {hasFilters ? "matching" : "latest"}{" "}
                  {displayed.length === 1 ? "article" : "articles"}
                </p>
              </div>

              <form
                role="search"
                className="mt-5"
                onSubmit={(event) => event.preventDefault()}
              >
                <label htmlFor="journal-search" className="sr-only">
                  Search articles
                </label>
                <div className="relative max-w-md">
                  <svg
                    aria-hidden
                    viewBox="0 0 20 20"
                    className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  >
                    <circle cx="9" cy="9" r="5.5" />
                    <path d="m13.5 13.5 3 3" />
                  </svg>
                  <input
                    id="journal-search"
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search by title, topic or category"
                    className="h-12 w-full rounded-input border border-line bg-white pl-11 pr-4 text-[0.9375rem] text-ink placeholder:text-ink-muted/70 focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15"
                  />
                </div>
              </form>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setFilter(allFilters)}
                  aria-pressed={filter === allFilters}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-pill border px-3.5 py-2 text-[0.8125rem] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep",
                    filter === allFilters
                      ? "border-brand bg-brand text-ink"
                      : "border-line bg-white text-ink-muted hover:border-brand hover:text-ink",
                  )}
                >
                  All articles
                  <span className="text-[0.6875rem] opacity-70">
                    {articles.length}
                  </span>
                </button>
                {categories.map((category) => (
                  <button
                    key={category.slug}
                    type="button"
                    onClick={() => setFilter(category.slug)}
                    aria-pressed={filter === category.slug}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-pill border px-3.5 py-2 text-[0.8125rem] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep",
                      filter === category.slug
                        ? "border-brand bg-brand text-ink"
                        : "border-line bg-white text-ink-muted hover:border-brand hover:text-ink",
                    )}
                  >
                    {category.name}
                    <span className="text-[0.6875rem] opacity-70">
                      {counts[category.slug] ?? 0}
                    </span>
                  </button>
                ))}
              </div>

              {activeCategory && (
                <p className="type-caption mt-4 max-w-2xl">
                  {activeCategory.description}
                </p>
              )}
            </div>

            {/* Article grid */}
            {displayed.length > 0 ? (
              <div className="mt-8 grid gap-5 sm:grid-cols-2">
                {displayed.map((article) => (
                  <ArticleCard key={article.slug} article={article} />
                ))}
              </div>
            ) : (
              <Card className="mt-8 p-8 text-center">
                <p className="type-h3">No articles match that search.</p>
                <p className="type-body mx-auto mt-2 max-w-md text-ink-muted">
                  {activeCategory && counts[activeCategory.slug] === 0
                    ? `Nothing has been written for ${activeCategory.name} yet. Announcements and updates will appear here once approved.`
                    : "Try a different word, or clear the filters to see every article."}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setFilter(allFilters);
                    setQuery("");
                  }}
                  className="mt-5 inline-flex h-11 items-center rounded-pill border border-line bg-white px-6 text-[0.9375rem] font-semibold text-ink transition-colors hover:border-brand hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep"
                >
                  Clear filters
                </button>
              </Card>
            )}

            {hasFilters && displayed.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setFilter(allFilters);
                  setQuery("");
                }}
                className="mt-6 rounded text-[0.8125rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 transition-colors hover:decoration-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep"
              >
                Clear search and filters
              </button>
            )}
          </div>

          {/* Popular rail */}
          <aside aria-labelledby="popular-heading" className="lg:sticky lg:top-28 lg:self-start">
            <Card className="p-6">
              <h2 id="popular-heading" className="type-h3">
                Popular articles
              </h2>
              <p className="type-caption mt-1.5">
                Editor-selected reading order. Readership figures are not yet
                available.
              </p>
              <div className="mt-5">
                <PopularList articles={popular} />
              </div>
            </Card>

            <Card tone="leaf" className="mt-5 p-6">
              <h2 className="type-h4">Browse by category</h2>
              <ul className="mt-3 space-y-2">
                {categories.map((category) => (
                  <li key={category.slug}>
                    <button
                      type="button"
                      onClick={() => {
                        setFilter(category.slug);
                        document
                          .getElementById("latest-articles")
                          ?.scrollIntoView({ behavior: "smooth", block: "start" });
                      }}
                      className="rounded text-left text-[0.875rem] text-ink-muted transition-colors hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep"
                    >
                      {category.name}
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
          </aside>
        </div>
      </div>
    </section>
  );
}
