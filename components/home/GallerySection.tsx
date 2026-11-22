import Image from "next/image";
import { Badge } from "@/components/ui/Badge";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHead } from "./SectionHead";
import { cn } from "@/lib/cn";

const items = [
  {
    src: "/images/recital.jpg",
    alt: "Illustrative photograph: a young student performing on a grand piano at a recital",
    caption: "Recital evening",
    wide: true,
  },
  {
    src: "/images/piano-hands.jpg",
    alt: "Illustrative photograph: hands playing a grand piano in warm light",
    caption: "Piano lesson in progress",
  },
  {
    src: "/images/classical-piano.jpg",
    alt: "Illustrative photograph: a grand piano in a warm, sunlit room",
    caption: "The classical repertoire studio",
  },
  {
    src: "/images/keyboard-workspace.jpg",
    alt: "Illustrative photograph: a keyboard, headphones and handwritten music on a desk",
    caption: "Keyboard and practice setup",
  },
  {
    src: "/images/theory-desk.jpg",
    alt: "Illustrative photograph: music theory notes and manuscript paper on a desk",
    caption: "Theory and musicianship class",
  },
  {
    src: "/images/exam-prep.jpg",
    alt: "Illustrative photograph: sheet music and exam preparation notes beside a piano",
    caption: "Examination preparation",
  },
];

/** Dedicated gallery page content. Every image is a labelled placeholder. */
export function GallerySection() {
  return (
    <section className="bg-white py-16 md:py-24">
      <div className="container-page">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHead
            eyebrow="Gallery"
            title="From the academy."
            intro="Studio classes, recitals, practice corners and milestone moments will be collected here as academy photographs are supplied."
          />
          <Badge tone="outline" className="bg-white/80">
            Placeholder content
          </Badge>
        </div>

        <Reveal>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <figure key={item.src} className={cn(item.wide && "sm:col-span-2")}>
                <div className="relative overflow-hidden rounded-image border border-line bg-white">
                  <Image
                    src={item.src}
                    alt={item.alt}
                    width={1200}
                    height={900}
                    sizes={
                      item.wide
                        ? "(min-width: 1024px) 760px, 100vw"
                        : "(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw"
                    }
                    className={cn(
                      "w-full object-cover",
                      item.wide ? "aspect-[16/10]" : "aspect-[4/3]",
                    )}
                  />
                  <span className="absolute left-3 top-3">
                    <Badge tone="sun" className="bg-white/90 text-[0.6875rem]">
                      Placeholder
                    </Badge>
                  </span>
                </div>
                <figcaption className="type-caption mt-2">
                  {item.caption} — academy photograph to be supplied.
                </figcaption>
              </figure>
            ))}
          </div>
        </Reveal>

        <p className="type-caption mt-8">
          Photographs of students will be published only after permission is
          received. Nothing on this page has been presented as a real event.
        </p>
      </div>
    </section>
  );
}
