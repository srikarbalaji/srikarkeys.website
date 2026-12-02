export default function StudentPortalLoading() {
  return (
    <div aria-busy="true" aria-live="polite" className="animate-pulse">
      <span className="sr-only">Loading portal content…</span>
      <div className="h-3 w-32 rounded-full bg-brand/20" />
      <div className="mt-3 h-8 w-72 max-w-full rounded-lg bg-ink/10" />
      <div className="mt-3 h-4 w-[28rem] max-w-full rounded bg-ink/5" />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <div
            key={index}
            className="h-[7.5rem] rounded-card border border-line bg-white/70"
          />
        ))}
      </div>
      <div className="mt-5 h-[22rem] rounded-card border border-line bg-white/70" />
    </div>
  );
}
