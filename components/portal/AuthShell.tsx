import Link from "next/link";
import { LogoLockup } from "@/components/site/Logo";
import { Eyebrow } from "@/components/ui/Badge";

const guarantees = [
  "Passwords are hashed with scrypt — never stored in plain text.",
  "The session token lives in an HttpOnly cookie and is verified on every request.",
  "Students see only their own record; parents only their linked children.",
  "Teachers are restricted to students assigned to them in the database.",
];

export function AuthShell({
  eyebrow,
  title,
  intro,
  children,
  aside,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  children: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-cream">
      <header className="border-b border-line bg-cream/90 backdrop-blur-sm">
        <div className="container-page flex h-[4.5rem] items-center justify-between gap-4">
          <Link href="/" aria-label="SriKeys Academy home" className="rounded-lg">
            <LogoLockup />
          </Link>
          <Link
            href="/"
            className="rounded text-[0.8125rem] font-semibold text-ink-muted transition-colors hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep"
          >
            ← Back to website
          </Link>
        </div>
      </header>

      <main className="container-page grid gap-10 py-12 md:py-16 lg:grid-cols-[1fr_minmax(0,27rem)] lg:items-start lg:gap-16">
        <div className="max-w-xl">
          <Eyebrow>{eyebrow}</Eyebrow>
          <h1 className="type-display-lg mt-4">{title}</h1>
          <p className="type-body-lg mt-4 text-ink-muted">{intro}</p>

          <div className="mt-8 rounded-card border border-line bg-white/70 p-5">
            <p className="type-label text-ink-muted">How your access is protected</p>
            <ul className="mt-3 space-y-2">
              {guarantees.map((item) => (
                <li
                  key={item}
                  className="flex gap-2.5 text-[0.875rem] leading-relaxed text-ink-muted"
                >
                  <svg
                    aria-hidden
                    viewBox="0 0 20 20"
                    className="mt-1 h-3.5 w-3.5 flex-none text-sage"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  >
                    <path d="m4 10.5 4 4 8-9" />
                  </svg>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {aside}
        </div>

        <div>{children}</div>
      </main>

      <footer className="border-t border-line py-6">
        <div className="container-page flex flex-wrap items-center justify-between gap-2 text-[0.75rem] text-ink-muted">
          <p>Private portal · SriKeys Academy</p>
          <p>Access is limited to authorised accounts.</p>
        </div>
      </footer>
    </div>
  );
}
