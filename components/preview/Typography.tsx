const hierarchy = [
  { role: "Hero heading", cls: "type-display-xl", size: "40 → 72px", font: "Fraunces", sample: "Where every learner finds their note." },
  { role: "Page title", cls: "type-display-lg", size: "34 → 56px", font: "Fraunces", sample: "Piano Programme" },
  { role: "Section heading", cls: "type-h2", size: "28 → 40px", font: "Fraunces", sample: "Find your programme" },
  { role: "Card heading", cls: "type-h3", size: "22 → 26px", font: "Fraunces", sample: "Beginner Piano · Grade 1–3" },
  { role: "Body text", cls: "type-body", size: "17 → 19px", font: "Plus Jakarta Sans", sample: "Technique, repertoire and theory taught together, at a pace that suits the learner." },
  { role: "Caption", cls: "type-caption", size: "14px", font: "Plus Jakarta Sans", sample: "Photo: Annual recital, March 2026" },
];

export function TypeSpecimen() {
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <div className="rounded-card border border-line bg-white p-6 shadow-warm-sm">
        <p className="type-label text-ink-muted">Display · Fraunces</p>
        <p className="mt-4 font-display text-[2.75rem] font-semibold leading-none tracking-tight text-ink">
          Aa Bb Cc
        </p>
        <p className="mt-3 font-display text-[1.125rem] leading-snug text-ink-muted">
          Warm, artistic and confident — used for every heading.
        </p>
        <p className="mt-4 text-[0.75rem] text-ink-muted">Weights 400 · 600 · 700</p>
      </div>

      <div className="rounded-card border border-line bg-white p-6 shadow-warm-sm">
        <p className="type-label text-ink-muted">Body & interface · Plus Jakarta Sans</p>
        <p className="mt-4 text-[2.75rem] font-semibold leading-none tracking-tight text-ink">
          Aa Bb Cc
        </p>
        <p className="mt-3 text-[1.125rem] leading-relaxed text-ink-muted">
          Clear and friendly at every size — used for text, labels and controls.
        </p>
        <p className="mt-4 text-[0.75rem] text-ink-muted">Weights 400 · 500 · 600 · 700</p>
      </div>

      <div className="rounded-card border border-line bg-white p-6 shadow-warm-sm">
        <p className="type-label text-ink-muted">Accent · Caveat</p>
        <p className="mt-4 font-hand text-[3rem] leading-none text-brand-deep">
          First lesson free!
        </p>
        <p className="mt-3 font-hand text-[1.5rem] leading-snug text-ink-muted">
          “Practise a little, every day.”
        </p>
        <p className="mt-4 text-[0.75rem] text-ink-muted">Handwritten accents only — never body copy</p>
      </div>
    </div>
  );
}

export function TypeHierarchy() {
  return (
    <div className="overflow-hidden rounded-card border border-line bg-white">
      <div className="hidden grid-cols-[9rem_1fr_1fr] gap-4 border-b border-line bg-cream/70 px-5 py-3 text-[0.75rem] font-semibold uppercase tracking-wider text-ink-muted md:grid">
        <span>Role</span>
        <span>Sample</span>
        <span>Specification</span>
      </div>
      {hierarchy.map((row) => (
        <div
          key={row.role}
          className="grid gap-2 border-b border-line px-5 py-5 last:border-0 md:grid-cols-[9rem_1fr_1fr] md:items-center md:gap-4"
        >
          <p className="text-[0.8125rem] font-semibold text-ink">{row.role}</p>
          <p className={`${row.cls} text-ink`}>{row.sample}</p>
          <p className="font-mono text-[0.6875rem] text-ink-muted">
            {row.font} · {row.size}
          </p>
        </div>
      ))}
    </div>
  );
}
