import { cn } from "@/lib/cn";

export function Accordion({
  items,
  className,
}: {
  items: Array<{ q: string; a: string }>;
  className?: string;
}) {
  return (
    <div className={cn("divide-y divide-line overflow-hidden rounded-card border border-line bg-white", className)}>
      {items.map((item, i) => (
        <details key={item.q} className="group" open={i === 0}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-[0.9375rem] font-semibold text-ink transition-colors hover:bg-cream/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-deep [&::-webkit-details-marker]:hidden">
            {item.q}
            <span
              aria-hidden
              className="grid h-7 w-7 flex-none place-items-center rounded-full border border-line text-brand-deep transition-transform duration-200 group-open:rotate-45"
            >
              <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M10 4v12M4 10h12" />
              </svg>
            </span>
          </summary>
          <div className="px-5 pb-5 text-[0.9375rem] leading-relaxed text-ink-muted">
            {item.a}
          </div>
        </details>
      ))}
    </div>
  );
}
