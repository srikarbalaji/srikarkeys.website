import type { Metadata } from "next";
import { PageShell } from "@/components/site/PageShell";
import { Hero } from "@/components/home/Hero";
import { AboutPreview } from "@/components/home/AboutPreview";
import { FounderPreview } from "@/components/home/FounderPreview";
import { WhySection } from "@/components/home/WhySection";
import { TestimonialsSection } from "@/components/home/TestimonialsSection";
import { BlogPreview } from "@/components/blog/BlogPreview";
import { CtaSection } from "@/components/home/CtaSection";
import { sortedArticles, toSummary } from "@/lib/blog";

export const metadata: Metadata = {
  title: "SriKeys Academy — Piano, Keyboard & Music Theory",
  description:
    "Structured, personal music education in piano, keyboard and music theory — from the first notes to graded exams, performance and a lifelong love of music.",
};

export default function HomePage() {
  return (
    <PageShell>
      <Hero />
      <AboutPreview />
      <FounderPreview />
      <WhySection />
      <TestimonialsSection />
      <BlogPreview articles={sortedArticles.slice(0, 3).map(toSummary)} />
      <CtaSection />
    </PageShell>
  );
}
