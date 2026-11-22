import { cn } from "@/lib/cn";

export function Card({
  children,
  className,
  tone = "white",
  interactive = false,
}: {
  children: React.ReactNode;
  className?: string;
  tone?: "white" | "cream" | "peach" | "leaf";
  interactive?: boolean;
}) {
  const tones = {
    white: "bg-white",
    cream: "bg-cream",
    peach: "bg-peach/50",
    leaf: "bg-leaf/70",
  } as const;

  return (
    <div
      className={cn(
        "rounded-card border border-line shadow-warm-sm",
        tones[tone],
        interactive &&
          "transition-all duration-300 ease-out hover:-translate-y-1 hover:border-brand/40 hover:shadow-warm",
        className,
      )}
    >
      {children}
    </div>
  );
}
