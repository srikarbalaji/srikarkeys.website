import type { Metadata } from "next";
import { PageShell } from "@/components/site/PageShell";
import { PageHead } from "@/components/site/PageHead";
import { CoursesSection } from "@/components/home/CoursesSection";
import { JourneySection } from "@/components/home/JourneySection";

export const metadata: Metadata = {
  title: "Courses · SriKeys Academy",
  description:
    "Piano, keyboard and music theory — structured programmes from beginner to Grade 8, with Trinity College London and ABRSM examination preparation.",
};

export default function CoursesPage() {
  return (
    <PageShell>
      <PageHead
        eyebrow="Courses"
        title="Music lessons that meet you where you are."
        intro="Three programmes, each with its own repertoire, goals and pace — taught one-to-one or in small groups, online and in the studio."
      />

      <CoursesSection />
      <JourneySection />
    </PageShell>
  );
}
