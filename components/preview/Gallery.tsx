import Image from "next/image";
import { cn } from "@/lib/cn";

const items = [
  { src: "/images/piano-hands.jpg", caption: "Grade 3 recital rehearsal", span: "md:col-span-2 md:row-span-2", alt: "Student playing piano" },
  { src: "/images/recital.jpg", caption: "Annual recital 2026", span: "", alt: "Child performing at a recital" },
  { src: "/images/faculty-meera.jpg", caption: "Theory workshop", span: "", alt: "Teacher at a theory workshop" },
  { src: "/images/faculty-arjun.jpg", caption: "Studio session", span: "md:col-span-2", alt: "Teacher in the studio" },
];

export function GalleryGrid() {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {items.map((item, i) => (
        <a
          key={item.caption}
          href="#"
          className={cn(
            "group relative overflow-hidden rounded-image border border-line bg-peach/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep focus-visible:ring-offset-2",
            item.span,
            i === 0 ? "col-span-2 aspect-[4/3] md:aspect-auto" : "aspect-square",
          )}
        >
          <Image
            src={item.src}
            alt={item.alt}
            fill
            sizes="(min-width: 768px) 45vw, 50vw"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
          />
          <span className="absolute inset-0 bg-gradient-to-t from-ink/55 via-ink/0 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
          <span className="absolute bottom-3 left-3 right-3 translate-y-2 text-[0.8125rem] font-medium text-white opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
            {item.caption}
          </span>
        </a>
      ))}
    </div>
  );
}

export function ImageTreatment() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      <figure>
        <div className="overflow-hidden rounded-image border border-line">
          <Image src="/images/piano-hands.jpg" alt="Standard rounded image treatment" width={600} height={450} className="aspect-[4/3] w-full object-cover" />
        </div>
        <figcaption className="type-caption mt-2">Rounded image · 20px</figcaption>
      </figure>

      <figure>
        <div className="relative overflow-hidden rounded-[28px_28px_28px_0] border border-line">
          <Image src="/images/recital.jpg" alt="Image with a single soft corner" width={600} height={450} className="aspect-[4/3] w-full object-cover" />
        </div>
        <figcaption className="type-caption mt-2">Soft single corner</figcaption>
      </figure>

      <figure>
        <div className="relative overflow-hidden rounded-t-[999px] rounded-b-image border border-line">
          <Image src="/images/faculty-ananya.jpg" alt="Portrait in an arch frame" width={600} height={750} className="aspect-[4/5] w-full object-cover" />
        </div>
        <figcaption className="type-caption mt-2">Arch portrait · faculty</figcaption>
      </figure>

      <figure>
        <div className="relative aspect-[4/3] overflow-hidden rounded-image border border-line bg-peach">
          <Image src="/images/faculty-meera.jpg" alt="Image with a warm colour overlay" fill sizes="300px" className="object-cover opacity-90" />
          <span aria-hidden className="absolute inset-0 bg-brand/20 mix-blend-multiply" />
          <span className="absolute bottom-3 left-3 rounded-pill bg-white/90 px-3 py-1 text-[0.6875rem] font-semibold text-ink">
            Colour overlay
          </span>
        </div>
        <figcaption className="type-caption mt-2">Warm brand wash</figcaption>
      </figure>
    </div>
  );
}
