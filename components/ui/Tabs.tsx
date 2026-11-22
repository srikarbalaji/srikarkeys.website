"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/cn";

export function Tabs({
  tabs,
}: {
  tabs: Array<{ label: string; content: React.ReactNode }>;
}) {
  const [active, setActive] = useState(0);
  const baseId = useId();

  return (
    <div>
      <div
        role="tablist"
        aria-label="Programme details"
        className="flex flex-wrap gap-1 rounded-pill border border-line bg-white p-1.5 shadow-warm-sm"
      >
        {tabs.map((tab, i) => (
          <button
            key={tab.label}
            role="tab"
            id={`${baseId}-tab-${i}`}
            aria-selected={active === i}
            aria-controls={`${baseId}-panel-${i}`}
            tabIndex={active === i ? 0 : -1}
            onClick={() => setActive(i)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") setActive((active + 1) % tabs.length);
              if (e.key === "ArrowLeft")
                setActive((active - 1 + tabs.length) % tabs.length);
            }}
            className={cn(
              "flex-1 rounded-pill px-4 py-2 text-[0.875rem] font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep",
              active === i
                ? "bg-brand text-ink shadow-warm-sm"
                : "text-ink-muted hover:bg-cream hover:text-ink",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {tabs.map((tab, i) => (
        <div
          key={tab.label}
          role="tabpanel"
          id={`${baseId}-panel-${i}`}
          aria-labelledby={`${baseId}-tab-${i}`}
          hidden={active !== i}
          className="pt-4 text-[0.9375rem] leading-relaxed text-ink-muted"
        >
          {tab.content}
        </div>
      ))}
    </div>
  );
}
