import type { Metadata } from "next";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { FullLogo, LogoLockup, LogoMark } from "@/components/site/Logo";
import { HeroSample } from "@/components/preview/HeroSample";
import { ColourGrid, DistributionBar } from "@/components/preview/Palette";
import { TypeSpecimen, TypeHierarchy } from "@/components/preview/Typography";
import { GalleryGrid, ImageTreatment } from "@/components/preview/Gallery";
import {
  MobileFrame,
  MobileHomePreview,
  MobileMenuPreview,
} from "@/components/preview/MobileShowcase";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Badge, Eyebrow } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Accordion } from "@/components/ui/Accordion";
import { Tabs } from "@/components/ui/Tabs";
import { Dropdown, Modal } from "@/components/ui/Overlays";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/Field";
import { CourseCard, FacultyCard, TestimonialCard } from "@/components/cards/Cards";
import { Reveal } from "@/components/ui/Reveal";

export const metadata: Metadata = {
  title: "Design system preview · SriKeys Academy",
  description: "Internal design system preview for SriKeys Academy.",
  robots: { index: false, follow: false },
};

const sections = [
  ["01", "logo", "Logo"],
  ["02", "colour", "Colour"],
  ["03", "type", "Typography"],
  ["04", "buttons", "Buttons"],
  ["05", "cards", "Cards"],
  ["06", "forms", "Forms"],
  ["07", "navigation", "Navigation"],
  ["08", "interactive", "Interactive"],
  ["09", "imagery", "Imagery"],
  ["10", "surfaces", "Surfaces"],
  ["11", "hero", "Sample hero"],
  ["12", "mobile", "Mobile"],
  ["13", "a11y", "Accessibility"],
  ["14", "maintenance", "Maintenance"],
];

function Section({
  id,
  index,
  title,
  intro,
  children,
}: {
  id: string;
  index: string;
  title: string;
  intro?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-28 border-t border-line/80 py-14 md:py-20">
      <div className="container-page">
        <div className="mb-8 md:mb-10">
          <p className="type-label text-brand-deep">Section {index}</p>
          <h2 className="type-h2 mt-2">{title}</h2>
          {intro && <p className="type-body measure mt-3 text-ink-muted">{intro}</p>}
        </div>
        {children}
      </div>
    </section>
  );
}

function Frame({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`overflow-hidden rounded-2xl border border-line bg-white shadow-warm-sm ${className ?? ""}`}>
      {children}
    </div>
  );
}

export default function DesignPreviewPage() {
  return (
    <div className="min-h-screen bg-cream">
      {/* Internal preview toolbar — never part of the public site */}
      <div className="sticky top-0 z-50 border-b border-line bg-ink text-cream">
        <div className="container-page flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
          <p className="text-[0.75rem] font-semibold uppercase tracking-[0.08em] text-sun">
            Design system preview
          </p>
          <p className="text-[0.75rem] text-cream/60">
            v1 · internal · not indexed
          </p>
          <nav aria-label="Preview sections" className="ml-auto hidden max-w-[60%] flex-wrap justify-end gap-1 md:flex">
            {sections.map(([n, id, label]) => (
              <a
                key={id}
                href={`#${id}`}
                title={label}
                aria-label={`Section ${n}: ${label}`}
                className="rounded px-1.5 py-0.5 text-[0.6875rem] font-medium text-cream/60 transition-colors hover:bg-cream/10 hover:text-sun"
              >
                {n}
              </a>
            ))}
          </nav>
        </div>
      </div>

      {/* Intro board */}
      <div className="paper border-b border-line">
        <div className="container-page py-12 md:py-16">
          <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
            <div>
              <Badge tone="orange">Task 02 · Brand &amp; design system</Badge>
              <h1 className="type-display-lg mt-5">
                The SriKeys look, built once and reused everywhere.
              </h1>
              <p className="type-body-lg measure mt-4 text-ink-muted">
                Every colour, font, radius and component on this page comes from a
                single token file. Approve this direction and it becomes the
                foundation for the website, the student portal and the admin
                dashboard.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                <Badge tone="peach">60/25/10/5 colour balance</Badge>
                <Badge tone="leaf">WCAG AA contrast</Badge>
                <Badge tone="outline">Fraunces + Plus Jakarta Sans</Badge>
                <Badge tone="sun">Reduced-motion aware</Badge>
              </div>
            </div>
            <div className="mx-auto w-full max-w-sm">
              <div className="sunburst rounded-[2rem] p-6">
                <div className="overflow-hidden rounded-2xl bg-white p-4 shadow-warm">
                  <FullLogo />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 01 Logo */}
      <Section
        id="logo"
        index="01"
        title="Logo presentation"
        intro="The uploaded artwork is the master brand mark. The square emblem is used small in headers; the full artwork appears large on brand surfaces. Coloured backgrounds use a multiply blend so the white backdrop disappears."
      >
        <div className="grid gap-4 md:grid-cols-3">
          <Frame className="p-0">
            <div className="flex h-44 items-center justify-center bg-white p-6">
              <FullLogo className="max-w-[15rem]" />
            </div>
            <p className="border-t border-line px-4 py-3 text-[0.75rem] text-ink-muted">
              Full mark · Pure White
            </p>
          </Frame>
          <Frame>
            <div className="flex h-44 items-center justify-center overflow-hidden bg-cream p-6">
              <FullLogo knockout className="max-w-[15rem]" />
            </div>
            <p className="border-t border-line px-4 py-3 text-[0.75rem] text-ink-muted">
              Full mark · Cream, knockout blend
            </p>
          </Frame>
          <Frame>
            <div className="flex h-44 items-center justify-center bg-leaf/70 p-6">
              <FullLogo knockout className="max-w-[15rem]" />
            </div>
            <p className="border-t border-line px-4 py-3 text-[0.75rem] text-ink-muted">
              Full mark · Very Light Green
            </p>
          </Frame>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <Card className="flex h-40 flex-col items-center justify-center gap-3">
            <LogoMark className="h-16 w-16" />
            <p className="type-caption">Emblem · 64px</p>
          </Card>
          <Card className="flex h-40 items-center justify-center">
            <LogoLockup />
          </Card>
          <div className="flex h-40 items-center justify-center rounded-card bg-ink p-4">
            <div className="rounded-2xl bg-white p-3">
              <LogoLockup className="scale-90" />
            </div>
          </div>
        </div>
        <p className="type-caption mt-4">
          Clear space: keep at least half the emblem height free on all sides.
          Minimum sizes: emblem 32px, full lockup 120px wide. Do not recolour,
          stretch or place the mark on mid-tone orange.
        </p>
      </Section>

      {/* 02 Colour */}
      <Section
        id="colour"
        index="02"
        title="Colour system"
        intro="Twelve warm tokens. Pure White and Cream carry surface area, Peach and Light Green band the page, Orange drives every action, Yellow adds sparkle. Text is warm espresso — never black."
      >
        <ColourGrid />
        <div className="mt-10 rounded-card border border-line bg-white p-6 shadow-warm-sm md:p-8">
          <h3 className="type-h3">Suggested distribution</h3>
          <p className="type-caption mt-1 mb-5">
            Use this ratio per page for a warm, calm result rather than an orange one.
          </p>
          <DistributionBar />
        </div>
      </Section>

      {/* 03 Typography */}
      <Section
        id="type"
        index="03"
        title="Typography"
        intro="Fraunces gives the artistic, hand-made warmth of the logo. Plus Jakarta Sans keeps every interface label and paragraph effortless to read. Caveat is reserved for tiny handwritten accents."
      >
        <TypeSpecimen />
        <div className="mt-8">
          <h3 className="type-h3 mb-4">Heading hierarchy</h3>
          <TypeHierarchy />
        </div>
      </Section>

      {/* 04 Buttons */}
      <Section
        id="buttons"
        index="04"
        title="Buttons, badges and labels"
        intro="Pill buttons with espresso text on orange for legibility. One primary action per view; everything else is secondary, ghost or a quiet link."
      >
        <Card className="p-6 md:p-8">
          <div className="grid gap-10 md:grid-cols-2">
            <div>
              <p className="type-label mb-4 text-ink-muted">Button variants</p>
              <div className="flex flex-wrap items-center gap-3">
                <Button>Book a Free Trial</Button>
                <Button variant="secondary">Explore Courses</Button>
                <Button variant="ghost">Learn more</Button>
                <Button variant="quiet">View all →</Button>
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Button size="sm">Small</Button>
                <Button size="md">Medium</Button>
                <Button size="lg">Large</Button>
                <Button disabled>Disabled</Button>
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <ButtonLink href="#" size="md">
                  Enrol now
                  <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="M4 10h12M11 5l5 5-5 5" />
                  </svg>
                </ButtonLink>
                <Button variant="secondary">
                  <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden>
                    <path d="M7 4.5v11l9-5.5-9-5.5z" />
                  </svg>
                  Watch showcase
                </Button>
              </div>
            </div>
            <div>
              <p className="type-label mb-4 text-ink-muted">Badges and pills</p>
              <div className="flex flex-wrap gap-2">
                <Badge tone="orange">Most popular</Badge>
                <Badge tone="sun">New term</Badge>
                <Badge tone="leaf">Beginners welcome</Badge>
                <Badge tone="peach">Piano</Badge>
                <Badge tone="outline">Grade 3</Badge>
                <Badge tone="ink">Trinity pathway</Badge>
              </div>

              <p className="type-label mb-3 mt-8 text-ink-muted">Eyebrow label</p>
              <Eyebrow>Meet the faculty</Eyebrow>

              <p className="type-label mb-2 mt-8 text-ink-muted">Text link</p>
              <a href="#" className="text-[0.9375rem] font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 transition-colors hover:decoration-brand">
                See the full syllabus →
              </a>
            </div>
          </div>
        </Card>
      </Section>

      {/* 05 Cards */}
      <Section
        id="cards"
        index="05"
        title="Cards"
        intro="20px corners, a warm one-pixel border and a soft peach shadow. Cards lift 4px on hover with a 300ms ease — never a bounce."
      >
        <p className="type-label mb-4 text-ink-muted">Course cards</p>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          <CourseCard
            title="Piano"
            level="Beginner → Grade 3"
            format="1-to-1 or small group"
            duration="45 min weekly"
            blurb="Build a secure technique and the confidence to play real music from the very first month."
            highlights={["Classical & contemporary repertoire", "Trinity / ABRSM pathway", "Termly progress report"]}
            image="/images/piano-hands.jpg"
          />
          <CourseCard
            title="Keyboard"
            level="All levels"
            format="Small group"
            duration="45 min weekly"
            blurb="Chords, rhythm and improvisation — ideal for singers, songwriters and film-music lovers."
            highlights={["Accompaniment & improvisation", "Band and backing-track work", "Annual performance"]}
            image="/images/keyboard-workspace.jpg"
            tone="leaf"
          />
          <CourseCard
            title="Music Theory"
            level="Grade 1 → 8"
            format="Online group"
            duration="60 min weekly"
            blurb="Read, hear and understand music — the knowledge that makes every lesson faster."
            highlights={["Grades 1–8 syllabus", "Aural and sight-reading", "Exam preparation"]}
            image="/images/theory-desk.jpg"
            tone="sun"
          />
        </div>

        <p className="type-label mb-4 mt-10 text-ink-muted">Faculty cards</p>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <FacultyCard name="Ananya Rao" role="Principal · Piano" credentials="M.Mus Performance · LTCL" instruments={["Piano", "Theory"]} image="/images/faculty-ananya.jpg" />
          <FacultyCard name="Arjun Menon" role="Piano & Keyboard" credentials="ATCL · ABRSM Grade 8 Distinction" instruments={["Piano", "Keyboard"]} image="/images/faculty-arjun.jpg" />
          <FacultyCard name="Meera Iyer" role="Music Theory" credentials="BMus · Grade 8 Theory" instruments={["Theory", "Aural"]} image="/images/faculty-meera.jpg" />
        </div>

        <p className="type-label mb-4 mt-10 text-ink-muted">Testimonial cards</p>
        <TestimonialCard
          featured
          quote="My daughter now sits at the piano on her own, working out songs she loves. That didn't happen before SriKeys — the teachers make her want to practise."
          name="Priya S."
          relationship="Parent of a Grade 2 student"
          location="Bengaluru"
        />
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          <TestimonialCard quote="The theory classes changed everything. I can finally hear what I'm reading." name="Aditya K." relationship="Adult learner" location="Online, Singapore" />
          <TestimonialCard quote="Warm, patient and incredibly well prepared for every lesson." name="Rekha M." relationship="Parent of two students" location="Chennai" />
          <TestimonialCard quote="I passed Grade 5 with distinction — and I actually enjoyed preparing for it." name="Sara T." relationship="Student" location="Hyderabad" />
        </div>
      </Section>

      {/* 06 Forms */}
      <Section
        id="forms"
        index="06"
        title="Forms and inputs"
        intro="12px input corners, a warm border and a 4px orange focus halo. Labels sit above every field; hints and errors are always visible text, never colour alone."
      >
        <Card className="p-6 md:p-8">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-4">
              <Field label="Student name" htmlFor="p-name" required>
                <Input id="p-name" placeholder="e.g. Ananya Rao" />
              </Field>
              <Field label="Email address" htmlFor="p-email" hint="We'll send the trial confirmation here." required>
                <Input id="p-email" type="email" placeholder="you@example.com" />
              </Field>
              <Field label="Programme" htmlFor="p-programme">
                <Select id="p-programme" defaultValue="piano">
                  <option value="piano">Piano</option>
                  <option value="keyboard">Keyboard</option>
                  <option value="theory">Music Theory</option>
                </Select>
              </Field>
              <Field label="Preferred time" htmlFor="p-time" error="Please choose a time slot.">
                <Input id="p-time" aria-invalid placeholder="Weekday evenings" />
              </Field>
            </div>
            <div className="space-y-4">
              <Field label="Tell us about the student" htmlFor="p-note" hint="Age, experience, favourite music — anything helps.">
                <Textarea id="p-note" placeholder="She is 9 and has played for about a year…" />
              </Field>
              <Field label="Lesson format" htmlFor="p-format">
                <Select id="p-format" defaultValue="one">
                  <option value="one">1-to-1</option>
                  <option value="group">Small group</option>
                  <option value="either">Not sure yet</option>
                </Select>
              </Field>
              <div className="space-y-3 pt-1">
                <Checkbox id="p-consent" label="I agree to be contacted about this enquiry." defaultChecked />
                <Checkbox id="p-photo" label="I consent to photographs at academy events." />
              </div>
              <Field label="Input (disabled state)" htmlFor="p-disabled">
                <Input id="p-disabled" value="Filled by the academy" disabled readOnly />
              </Field>
            </div>
          </div>
          <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-line pt-6">
            <Button>Book my free trial</Button>
            <Button variant="ghost">Save for later</Button>
            <p className="type-caption ml-auto">We reply within one working day.</p>
          </div>
        </Card>
      </Section>

      {/* 07 Navigation */}
      <Section
        id="navigation"
        index="07"
        title="Navigation and footer"
        intro="The header condenses to a cream bar with a warm shadow on scroll. On mobile it becomes a full-height cream sheet with large display links and the trial button pinned last."
      >
        <div className="space-y-4">
          <Frame>
            <Header />
            <div className="border-t border-line bg-cream/40 px-5 py-10 text-center">
              <p className="type-caption">Header (live component — scroll, then open the mobile menu at small widths)</p>
            </div>
          </Frame>

          <Card className="flex flex-wrap items-center gap-3 p-5">
            <p className="type-label mr-2 text-ink-muted">Dropdown</p>
            <Dropdown label="Filter by level" items={["Beginner", "Grade 1–3", "Grade 4–5", "Grade 6–8"]} />
            <Dropdown label="Sort" items={["Newest", "Most popular", "A–Z"]} />
          </Card>
        </div>

        <div className="mt-8 overflow-hidden rounded-2xl border border-line">
          <Footer />
        </div>
      </Section>

      {/* 08 Interactive */}
      <Section
        id="interactive"
        index="08"
        title="Accordions, tabs and dialogs"
        intro="Native-first where possible: accordions use details/summary, dialogs use the native dialog element with a blurred backdrop. All are fully keyboard operable."
      >
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-4">
            <p className="type-label text-ink-muted">Accordion</p>
            <Accordion
              items={[
                { q: "Do we need an instrument at home?", a: "A keyboard with weighted keys is enough to begin. We'll advise on the right instrument and budget once the student's level is clear." },
                { q: "How long is a lesson?", a: "45 minutes weekly for beginners, 60 minutes from Grade 4. Theory sessions run for 60 minutes." },
                { q: "Are lessons online or in person?", a: "Both. Online lessons use the same syllabus and the same teacher, with recordings of key explanations shared afterwards." },
              ]}
            />
          </div>
          <div className="space-y-4">
            <p className="type-label text-ink-muted">Tabs</p>
            <div className="rounded-card border border-line bg-white p-5 shadow-warm-sm">
              <Tabs
                tabs={[
                  { label: "Overview", content: "A structured pathway from the first scale to grade exams, with technique, repertoire and theory taught together." },
                  { label: "Syllabus", content: "Twelve modules per year, each with a technique focus, two pieces, sight-reading and a listening task." },
                  { label: "Assessment", content: "Termly progress report, quarterly report card, and optional Trinity or ABRSM exams." },
                ]}
              />
            </div>

            <p className="type-label pt-2 text-ink-muted">Modal dialog</p>
            <Modal triggerLabel="Book a trial class" title="Book a free trial class">
              <p>
                Choose a 30-minute slot with a teacher who suits the student's level.
                No payment and no obligation — we'll confirm by email within one
                working day.
              </p>
              <div className="mt-4 rounded-xl border border-line bg-cream/70 p-4 text-[0.875rem]">
                <p className="font-semibold text-ink">What you'll need</p>
                <p className="mt-1">A keyboard or piano, and a quiet space. That's all.</p>
              </div>
            </Modal>
          </div>
        </div>
      </Section>

      {/* 09 Imagery */}
      <Section
        id="imagery"
        index="09"
        title="Image and gallery treatment"
        intro="Photography is warm, natural and human — hands on keys, students mid-phrase, sunlight through a studio. Images carry 16–24px corners and a 1px warm border, never a heavy frame."
      >
        <GalleryGrid />
        <div className="mt-8">
          <ImageTreatment />
        </div>
        <div className="mt-8 grid gap-4 rounded-card border border-line bg-white p-6 md:grid-cols-3">
          <div>
            <p className="type-label text-ink-muted">Photography rules</p>
            <p className="type-caption mt-2">
              Warm natural light, real students and teachers, hands and faces in
              frame. Avoid cold blue tones and sterile stock imagery.
            </p>
          </div>
          <div>
            <p className="type-label text-ink-muted">Illustration</p>
            <p className="type-caption mt-2">
              Flat motifs from the logo — notes, leaves, sparkles, staff lines —
              drawn in cream and orange linework, used as small accents only.
            </p>
          </div>
          <div>
            <p className="type-label text-ink-muted">Alt text</p>
            <p className="type-caption mt-2">
              Every image needs a description of what it shows, not what it is
              called. Decorative artwork is hidden from screen readers.
            </p>
          </div>
        </div>
      </Section>

      {/* 10 Surfaces */}
      <Section
        id="surfaces"
        index="10"
        title="Section surfaces"
        intro="Five surfaces, one per section maximum. Cream is the default page, white lifts content, peach and light green separate ideas, and one deep band per page carries the emotional peak."
      >
        <div className="overflow-hidden rounded-card border border-line">
          {[
            { name: "Pure White · #FFFFFF", cls: "bg-white", body: "Content-heavy sections: cards, forms, articles." },
            { name: "Cream · #FFF7E8", cls: "bg-cream", body: "Default page background and alternating bands." },
            { name: "Soft Peach · #FBDCC4", cls: "bg-peach/55", body: "Warm separation: galleries, previews, quotes." },
            { name: "Very Light Green · #DFE8C8", cls: "bg-leaf/70", body: "Soft closing bands, footer, success states." },
            { name: "Deep band · Warm Orange", cls: "bg-brand", body: "One per page: Student Corner showcase." },
          ].map((band) => (
            <div key={band.name} className={`${band.cls} border-b border-line px-6 py-8 last:border-0 md:px-10 md:py-10`}>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className={`font-display text-[1.375rem] font-semibold ${band.name.includes("Orange") ? "text-ink" : "text-ink"}`}>
                    {band.name}
                  </p>
                  <p className="mt-1 text-[0.875rem] text-ink-muted">{band.body}</p>
                </div>
                <Badge tone="outline" className="bg-white/70">Surface</Badge>
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* 11 Hero */}
      <Section
        id="hero"
        index="11"
        title="Sample hero"
        intro="Not the homepage — an illustration of how the system composes at full scale. One headline, one primary action, one supporting image, and a warm glow tying it back to the logo."
      >
        <div className="overflow-hidden rounded-2xl border border-line shadow-warm">
          <HeroSample />
        </div>
        <p className="type-caption mt-3">
          Illustrative composition only. The homepage is Task 03 and will be built
          from these components once this system is approved.
        </p>
      </Section>

      {/* 12 Mobile */}
      <Section
        id="mobile"
        index="12"
        title="Mobile layouts"
        intro="Mobile is designed first, not shrunk: type scales down fluidly, grids become single columns, primary actions become full-width, and the menu becomes a large-touch sheet. Tap targets are at least 44px."
      >
        <div className="flex flex-wrap items-start justify-center gap-8">
          <MobileFrame label="Home · 390px viewport">
            <MobileHomePreview />
          </MobileFrame>
          <MobileFrame label="Navigation sheet · 390px viewport">
            <MobileMenuPreview />
          </MobileFrame>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-4">
          {[
            ["360px", "Mobile — single column, 20px gutters, 44px tap targets"],
            ["768px", "Tablet — two-column grids, 32px gutters"],
            ["1024px", "Laptop — desktop nav appears, three-column cards"],
            ["1440px", "Desktop — 1200px content width, generous whitespace"],
          ].map(([width, note]) => (
            <Card key={width} className="p-5">
              <p className="font-display text-[1.5rem] font-semibold text-brand-deep">{width}</p>
              <p className="type-caption mt-1">{note}</p>
            </Card>
          ))}
        </div>
      </Section>

      {/* 13 Accessibility */}
      <Section
        id="a11y"
        index="13"
        title="Accessibility"
        intro="Built into the components, not added afterwards. This is what keeps the site usable for every parent and student."
      >
        <div className="grid gap-5 md:grid-cols-2">
          <Card className="p-6">
            <h3 className="type-h3">Contrast pairings</h3>
            <ul className="mt-4 space-y-2.5">
              {[
                ["Espresso on Cream", "11.9:1", "bg-cream text-ink"],
                ["Espresso on Orange", "4.9:1", "bg-brand text-ink"],
                ["Deep Ember on Cream", "6.4:1", "bg-cream text-brand-deep"],
                ["Espresso on Sunshine", "9.6:1", "bg-sun text-ink"],
              ].map(([label, ratio, cls]) => (
                <li key={label} className={`flex items-center justify-between rounded-xl border border-line px-4 py-3 text-[0.875rem] ${cls}`}>
                  <span className="font-medium">{label}</span>
                  <span className="font-mono text-[0.75rem]">{ratio} AA</span>
                </li>
              ))}
            </ul>
            <p className="type-caption mt-4">
              White text is never used on orange below 18px — use espresso or deep
              ember instead.
            </p>
          </Card>

          <Card className="p-6">
            <h3 className="type-h3">Interaction basics</h3>
            <ul className="mt-4 space-y-3 text-[0.9375rem] text-ink-muted">
              {[
                "Visible 2px deep-ember focus ring on every interactive element.",
                "Buttons and inputs have accessible names and states.",
                "Accordions and dialogs use native, screen-reader-friendly elements.",
                "All motion respects prefers-reduced-motion.",
                "Body text is 17px with 1.65 line-height and a 68-character measure.",
                "Colour is never the only signal — errors carry text.",
              ].map((item) => (
                <li key={item} className="flex gap-2.5">
                  <svg aria-hidden viewBox="0 0 20 20" className="mt-1 h-4 w-4 flex-none text-sage" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                    <path d="m4 10.5 4 4 8-9" />
                  </svg>
                  {item}
                </li>
              ))}
            </ul>
            <p className="type-label mt-6 text-ink-muted">Try it</p>
            <div className="mt-2 flex gap-3">
              <Button variant="secondary">Tab to me</Button>
              <Input aria-label="Focus ring example" placeholder="Focus me" className="max-w-40" />
            </div>
          </Card>
        </div>
      </Section>

      {/* 14 Maintenance */}
      <Section
        id="maintenance"
        index="14"
        title="How this stays easy to change"
        intro="You will never need to open a file to change a colour. Everything below is designed so a plain-English request updates the whole platform at once."
      >
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[
            ["One token file", "app/globals.css holds every colour, font, radius and shadow. Change '#F0741F' there and every button, badge and link updates."],
            ["One type scale", "Hero, page, section and card headings use .type-* classes, so the hierarchy can never drift between pages."],
            ["Reusable components", "Buttons, cards, inputs and badges are single components in components/ui. A change reaches the website, portal and admin at once."],
            ["Content, not code", "Courses, faculty, testimonials and gallery items will be editable in the admin panel once it is built — no code involved."],
            ["Plain-English changes", "Ask for 'make the orange slightly softer' or 'larger body text' and it is a one-line token edit, not a redesign."],
            ["Documented decisions", "This preview page is the reference: new pages must reuse these components rather than invent new styles."],
          ].map(([title, body]) => (
            <Card key={title} className="p-6">
              <h3 className="type-h4">{title}</h3>
              <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-muted">{body}</p>
            </Card>
          ))}
        </div>

        <Card className="mt-6 p-6">
          <p className="type-label text-ink-muted">Project structure</p>
          <pre className="mt-3 overflow-x-auto rounded-xl bg-cream/80 p-4 font-mono text-[0.75rem] leading-relaxed text-ink">
{`app/
  globals.css          ← all brand tokens live here
  layout.tsx           ← fonts (Fraunces, Plus Jakarta Sans, Caveat)
  design-preview/      ← this internal page (noindex)
components/
  ui/                  ← buttons, cards, inputs, tabs, modal…
  site/                ← header, footer, logo
  cards/               ← course, faculty, testimonial
  preview/             ← preview-only boards
lib/
  site.ts              ← navigation and academy details`}
          </pre>
        </Card>
      </Section>

      <Reveal>
        <div className="border-t border-line bg-white py-12">
          <div className="container-page text-center">
            <p className="type-label text-brand-deep">End of preview</p>
            <h2 className="type-h2 mt-2">Approve this direction?</h2>
            <p className="type-body mx-auto mt-3 max-w-xl text-ink-muted">
              Once approved, these components become the foundation of the
              homepage, all public pages, the student portal and the admin
              dashboard.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <ButtonLink href="#colour">Review the palette</ButtonLink>
              <ButtonLink href="#hero" variant="secondary">See the sample hero</ButtonLink>
            </div>
          </div>
        </div>
      </Reveal>
    </div>
  );
}
