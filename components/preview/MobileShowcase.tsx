import Image from "next/image";
import { Badge } from "@/components/ui/Badge";
import { buttonClass } from "@/components/ui/Button";
import { LogoLockup } from "@/components/site/Logo";

export function MobileFrame({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <figure className="flex flex-col items-center">
      <div className="w-[358px] overflow-hidden rounded-[2.25rem] border-[9px] border-ink bg-cream shadow-warm-lg">
        <div className="flex h-6 items-center justify-center">
          <span className="h-1.5 w-16 rounded-full bg-ink/15" />
        </div>
        {children}
      </div>
      <figcaption className="type-caption mt-3">{label}</figcaption>
    </figure>
  );
}

export function MobileHomePreview() {
  return (
    <div>
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <LogoLockup className="scale-90 origin-left" />
        <span className="grid h-9 w-9 place-items-center rounded-full border border-line bg-white">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </span>
      </div>

      <div className="paper px-5 py-7">
        <p className="type-label text-[0.625rem] text-brand-deep">
          Piano · Keyboard · Theory
        </p>
        <h2 className="type-display-lg mt-3 text-[2.125rem]">
          Where every learner finds their <span className="text-brand">note</span>.
        </h2>
        <p className="mt-3 text-[0.875rem] leading-relaxed text-ink-muted">
          Structured, joyful music education with qualified mentors.
        </p>
        <div className="mt-5 flex flex-col gap-2">
          <span className={buttonClass("primary", "md", "w-full")}>Book a Free Trial</span>
          <span className={buttonClass("secondary", "md", "w-full")}>Explore Courses</span>
        </div>

        <div className="mt-6 overflow-hidden rounded-2xl border border-line">
          <Image
            src="/images/piano-hands.jpg"
            alt="Student hands playing piano"
            width={600}
            height={450}
            className="aspect-[4/3] w-full object-cover"
          />
        </div>

        <div className="mt-4 rounded-2xl border border-line bg-white p-4 shadow-warm-sm">
          <Badge tone="sun">Most popular</Badge>
          <p className="mt-2 font-display text-[1.125rem] font-semibold text-ink">
            Piano · Beginner
          </p>
          <p className="type-caption mt-0.5">1-to-1 · 45 min weekly · Trinity pathway</p>
          <span className={buttonClass("ghost", "sm", "mt-2 px-0")}>Explore →</span>
        </div>
      </div>
    </div>
  );
}

export function MobileMenuPreview() {
  return (
    <div className="relative min-h-[34rem]">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <LogoLockup className="scale-90 origin-left" />
        <span className="grid h-9 w-9 place-items-center rounded-full border border-line bg-white">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </span>
      </div>
      <nav className="px-4 py-4">
        {["About", "Courses", "Faculty", "Student Corner", "Gallery", "Blog", "Contact"].map((item) => (
          <div key={item} className="rounded-xl px-2 py-2.5 font-display text-[1.25rem] font-semibold text-ink">
            {item}
          </div>
        ))}
        <div className="mt-3 flex flex-col gap-2 border-t border-line pt-4">
          <span className={buttonClass("primary", "md", "w-full")}>Book a Free Trial</span>
          <span className={buttonClass("secondary", "md", "w-full")}>Sign in</span>
        </div>
      </nav>
    </div>
  );
}
