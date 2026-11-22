import type { MetadataRoute } from "next";
import { publishedArticles } from "@/lib/blog";
import { siteUrl } from "@/lib/site";

const staticRoutes = [
  { path: "/", priority: 1 },
  { path: "/about", priority: 0.8 },
  { path: "/courses", priority: 0.9 },
  { path: "/gallery", priority: 0.6 },
  { path: "/student-corner", priority: 0.6 },
  { path: "/blog", priority: 0.8 },
  { path: "/contact", priority: 0.7 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...staticRoutes.map((route) => ({
      url: `${siteUrl}${route.path}`,
      changeFrequency: "monthly" as const,
      priority: route.priority,
    })),
    // Only approved articles are submitted; drafts stay out until published.
    ...publishedArticles.map((article) => ({
      url: `${siteUrl}/blog/${article.slug}`,
      lastModified: new Date(`${article.publishedAt}T00:00:00Z`),
      changeFrequency: "yearly" as const,
      priority: 0.6,
    })),
  ];
}
