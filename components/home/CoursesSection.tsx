import { Badge } from "@/components/ui/Badge";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Reveal } from "@/components/ui/Reveal";
import { CourseCard } from "@/components/cards/Cards";
import { courseEnquiryHref } from "@/lib/site";
import { SectionHead } from "./SectionHead";

type Course = {
  title: string;
  level: string;
  format: string;
  frequency: string;
  description: string[];
  learn: string[];
  image: string;
  tone: "peach" | "leaf" | "sun";
};

const courses: Course[] = [
  {
    title: "Piano",
    level: "Beginner to Advanced",
    format: "1-to-1 or Small Group",
    frequency: "Weekly · 40–60 minutes per class",
    description: [
      "Develop a strong foundation in piano through structured lessons that combine technical development, Western classical music, musical understanding and expressive performance.",
      "Students progress through carefully selected repertoire while developing the skills and confidence to become independent musicians.",
    ],
    learn: [
      "Western classical piano repertoire",
      "Classical technique and finger development",
      "Scales, arpeggios and technical exercises",
      "Sight-reading and aural development",
      "Musical interpretation and expression",
      "Music theory integrated into piano lessons",
      "Trinity College London and ABRSM examination preparation",
      "Performance preparation and musical confidence",
    ],
    image: "/images/piano-hands.jpg",
    tone: "peach",
  },
  {
    title: "Keyboard",
    level: "Beginner to Advanced",
    format: "1-to-1 or Small Group",
    frequency: "Weekly · 40–60 minutes per class",
    description: [
      "Explore different musical styles and develop the ability to play, accompany and perform with confidence.",
      "Our keyboard programme introduces students to a wide range of musical genres, combining practical playing skills with creativity, rhythm and musical understanding.",
    ],
    learn: [
      "Rock & Pop",
      "Western classical music",
      "Jazz fundamentals",
      "Contemporary music",
      "Chords, scales and harmony",
      "Accompaniment techniques",
      "Rhythm and ear training",
      "Improvisation",
      "Playing with backing tracks",
      "Ensemble and band performance",
      "Relevant graded examination preparation",
    ],
    image: "/images/keyboard-workspace.jpg",
    tone: "leaf",
  },
  {
    title: "Music Theory",
    level: "Grade 1–8",
    format: "Online Group or 1-to-1",
    frequency: "Weekly · 40–60 minutes per class",
    description: [
      "Understand the language behind music. Music theory helps students develop a deeper understanding of musical structure, harmony, rhythm and composition.",
      "The programme supports instrumental learning while allowing students to develop independent musical thinking.",
    ],
    learn: [
      "Musical notation and terminology",
      "Rhythm and time signatures",
      "Scales and key signatures",
      "Intervals and chords",
      "Harmony and musical structure",
      "Aural skills",
      "Sight-reading",
      "Composition fundamentals",
      "Trinity College London and ABRSM Music Theory examination preparation",
    ],
    image: "/images/theory-desk.jpg",
    tone: "sun",
  },
];

export function CoursesSection() {
  return (
    <section id="courses" className="bg-white py-20 md:py-28">
      <div className="container-page">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHead
            eyebrow="Our Courses"
            title="Three programmes, one clear standard."
            intro="Every student has a different musical journey. At SriKeys Academy, our programmes combine structured teaching, individual attention and regular feedback to help students develop strong musical foundations, technical skills and artistic confidence."
          />
          <Link
            href="/contact"
            className="rounded text-[0.9375rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 transition-colors hover:decoration-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep"
          >
            Not sure where to start? Talk to us →
          </Link>
        </div>

        <Reveal>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => (
              <CourseCard
                key={course.title}
                title={course.title}
                level={course.level}
                format={course.format}
                duration={course.frequency}
                blurb={course.description[0]}
                details={course.description.slice(1)}
                highlights={course.learn}
                image={course.image}
                tone={course.tone}
                enquiryHref={courseEnquiryHref(course.title)}
              />
            ))}

            <Card
              tone="leaf"
              className="flex flex-col justify-between gap-6 p-7 sm:col-span-2 md:flex-row md:items-center lg:col-span-3"
            >
              <div>
                <Badge tone="outline" className="bg-white/80">
                  Guidance
                </Badge>
                <h3 className="type-h3 mt-4">Not sure where to begin?</h3>
                <p className="mt-2 max-w-2xl text-[0.9375rem] leading-relaxed text-ink-muted">
                  Tell us the student&apos;s age, experience and musical goals. We
                  will suggest the right course, teacher and starting point.
                </p>
              </div>
              <Link
                href="/contact#enquiry"
                className="inline-flex flex-none items-center gap-2 self-start rounded text-[0.9375rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 transition-colors hover:decoration-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep"
              >
                Ask us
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
            </Card>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
