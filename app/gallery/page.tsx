import type { Metadata } from "next";
import { PageShell } from "@/components/site/PageShell";
import { PageHead } from "@/components/site/PageHead";
import { GallerySection } from "@/components/home/GallerySection";

export const metadata: Metadata = {
  title: "Gallery · SriKeys Academy",
  description:
    "A gallery of academy life at SriKeys — lessons, practice, recitals and milestone moments. Photographs are placeholders pending supply.",
};

export default function GalleryPage() {
  return (
    <PageShell>
      <PageHead
        eyebrow="Gallery"
        title="Life at the academy."
        intro="Lessons, practice corners, recitals and the small moments in between. Every image here is a clearly marked placeholder until academy photographs are supplied."
      />

      <GallerySection />
    </PageShell>
  );
}
