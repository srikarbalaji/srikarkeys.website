import { cn } from "@/lib/cn";

type Tone = "orange" | "sun" | "leaf" | "peach" | "outline" | "ink";

const tones: Record<Tone, string> = {
  orange: "bg-brand/12 text-brand-deep",
  sun: "bg-sun-soft text-ink",
  leaf: "bg-leaf text-sage",
  peach: "bg-peach text-ink",
  outline: "border border-line text-ink-muted bg-white/60",
  ink: "bg-ink text-cream",
};

export function Badge({
  children,
  tone = "orange",
  className,
}: {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-pill px-3 py-1 text-[0.75rem] font-semibold tracking-wide",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Eyebrow({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <p
      className={cn(
        "type-label flex items-center gap-2 text-brand-deep",
        className,
      )}
    >
      <span aria-hidden className="inline-block h-px w-6 bg-brand-deep/50" />
      {children}
    </p>
  );
}
