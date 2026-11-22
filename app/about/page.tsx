import type { Metadata } from "next";
import { PageShell } from "@/components/site/PageShell";
import { PageHead } from "@/components/site/PageHead";
import { AboutSection } from "@/components/home/AboutSection";
import { FounderSection } from "@/components/home/FounderSection";

export const metadata: Metadata = {
  title: "About Us · SriKeys Academy",
  description:
    "SriKeys Academy's story, teaching philosophy and founder — a music school built on secure technique, musical understanding and disciplined, personal learning.",
};

export default function AboutPage() {
  return (
    <PageShell>
      <PageHead
        eyebrow="About Us"
        title="The story, philosophy and people behind SriKeys."
        intro="SriKeys Academy exists for students who want to understand music, not just play it. Here is what we believe, how we teach and who leads the academy."
      />

      <AboutSection />
      <FounderSection />
    </PageShell>
  );
}
