import { Eyebrow } from "@/components/ui/Badge";

/** Consistent page opening band for every dedicated page. */
export function PageHead({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="grain relative overflow-hidden border-b border-line bg-cream">
      <div
        aria-hidden
        className="sunburst pointer-events-none absolute -right-40 -top-56 h-[38rem] w-[38rem] rounded-full opacity-60"
      />

      <div className="container-page relative py-14 md:py-20">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="type-display-lg mt-4 max-w-3xl">{title}</h1>
        {intro && (
          <p className="type-body-lg measure mt-5 text-ink-muted">{intro}</p>
        )}
        {children}
      </div>
    </section>
  );
}
