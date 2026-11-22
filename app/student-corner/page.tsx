import type { Metadata } from "next";
import { PageShell } from "@/components/site/PageShell";
import { PageHead } from "@/components/site/PageHead";
import { AchievementsSection } from "@/components/home/AchievementsSection";
import { TestimonialsSection } from "@/components/home/TestimonialsSection";

export const metadata: Metadata = {
  title: "Student Corner · SriKeys Academy",
  description:
    "Performances, examination results, musical milestones and what parents and students say about learning at SriKeys Academy.",
};

export default function StudentCornerPage() {
  return (
    <PageShell>
      <PageHead
        eyebrow="Student Corner"
        title="A place to celebrate what students work for."
        intro="Performances, results, milestones and the words of the families who make the academy what it is."
      />

      <AchievementsSection />
      <TestimonialsSection />
    </PageShell>
  );
}
