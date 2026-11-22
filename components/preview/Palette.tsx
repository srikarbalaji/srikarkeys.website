import { cn } from "@/lib/cn";

type Swatch = {
  name: string;
  token: string;
  hex: string;
  use: string;
  className: string;
  darkText?: boolean;
};

const swatches: Swatch[] = [
  { name: "Warm Orange", token: "--color-brand", hex: "#F0741F", use: "Primary buttons, key highlights", className: "bg-brand", darkText: true },
  { name: "Deep Ember", token: "--color-brand-deep", hex: "#B94E0D", use: "Links, small text, hover", className: "bg-brand-deep" },
  { name: "Sunshine Yellow", token: "--color-sun", hex: "#FFC93C", use: "Badges, sparkle, accents", className: "bg-sun", darkText: true },
  { name: "Light Sunshine", token: "--color-sun-soft", hex: "#FFE7A8", use: "Chips, soft highlights", className: "bg-sun-soft", darkText: true },
  { name: "Cream", token: "--color-cream", hex: "#FFF7E8", use: "Page background", className: "bg-cream", darkText: true },
  { name: "Soft Peach", token: "--color-peach", hex: "#FBDCC4", use: "Section bands, artwork glow", className: "bg-peach", darkText: true },
  { name: "Very Light Green", token: "--color-leaf", hex: "#DFE8C8", use: "Closing bands, success tints", className: "bg-leaf", darkText: true },
  { name: "Deep Sage", token: "--color-sage", hex: "#7C8F5A", use: "Success text, leaf accents", className: "bg-sage" },
  { name: "Pure White", token: "--color-white", hex: "#FFFFFF", use: "Cards, content surfaces", className: "bg-white border border-line", darkText: true },
  { name: "Warm Espresso", token: "--color-ink", hex: "#3A2A1E", use: "Headings and body text", className: "bg-ink" },
  { name: "Muted Text", token: "--color-ink-muted", hex: "#6F5B4A", use: "Secondary text, captions", className: "bg-ink-muted" },
  { name: "Warm Border", token: "--color-line", hex: "#EFE0CE", use: "Card borders, table rules", className: "bg-line", darkText: true },
];

export function ColourGrid() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {swatches.map((s) => (
        <div
          key={s.token}
          className="overflow-hidden rounded-2xl border border-line bg-white shadow-warm-sm"
        >
          <div className={cn("flex h-24 items-end p-3", s.className)}>
            <span
              className={cn(
                "font-mono text-[0.6875rem] font-medium tracking-wide",
                s.darkText ? "text-ink/70" : "text-white/85",
              )}
            >
              {s.hex}
            </span>
          </div>
          <div className="px-3.5 py-3">
            <p className="text-[0.875rem] font-semibold text-ink">{s.name}</p>
            <p className="mt-0.5 font-mono text-[0.625rem] text-ink-muted">{s.token}</p>
            <p className="type-caption mt-1.5 text-[0.75rem] leading-snug">{s.use}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

const distribution = [
  { label: "White & Cream", value: 60, className: "bg-cream border-r border-line", text: "text-ink" },
  { label: "Peach & Light Green", value: 25, className: "bg-peach", text: "text-ink" },
  { label: "Orange", value: 10, className: "bg-brand", text: "text-ink" },
  { label: "Yellow", value: 5, className: "bg-sun", text: "text-ink" },
];

export function DistributionBar() {
  return (
    <div>
      <div className="flex h-14 overflow-hidden rounded-2xl border border-line shadow-warm-sm">
        {distribution.map((d) => (
          <div
            key={d.label}
            style={{ width: `${d.value}%` }}
            className={cn("flex items-center justify-center text-[0.6875rem] font-bold", d.className, d.text)}
          >
            {d.value}%
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
        {distribution.map((d) => (
          <span key={d.label} className="flex items-center gap-2 text-[0.8125rem] text-ink-muted">
            <span className={cn("h-3 w-3 rounded-full border border-line", d.className.split(" ")[0])} />
            {d.label}
          </span>
        ))}
      </div>
    </div>
  );
}
