import { Eyebrow } from "@/components/ui/Badge";
import { cn } from "@/lib/cn";

export function SectionHead({
  eyebrow,
  title,
  intro,
  className,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
  className?: string;
}) {
  return (
    <div className={cn("max-w-2xl", className)}>
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className="type-h2 mt-3">{title}</h2>
      {intro && <p className="type-body mt-4 text-ink-muted">{intro}</p>}
    </div>
  );
}
