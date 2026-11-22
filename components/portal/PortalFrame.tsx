import Link from "next/link";
import { LogoLockup } from "@/components/site/Logo";
import { Badge } from "@/components/ui/Badge";
import { buttonClass } from "@/components/ui/Button";

/** Header and page frame shared by the authenticated portal pages. */
export function PortalFrame({
  portalName,
  userName,
  userEmail,
  roleLabel,
  children,
}: {
  portalName: string;
  userName: string;
  userEmail: string;
  roleLabel: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-cream">
      <header className="sticky top-0 z-30 border-b border-line bg-cream/95 backdrop-blur-md">
        <div className="container-page flex min-h-[4.5rem] flex-wrap items-center justify-between gap-3 py-2">
          <div className="flex items-center gap-3">
            <Link href="/" aria-label="SriKeys Academy home" className="rounded-lg">
              <LogoLockup />
            </Link>
            <span className="hidden sm:block">
              <Badge tone="peach">{portalName}</Badge>
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden text-right md:block">
              <p className="text-[0.8125rem] font-semibold leading-tight text-ink">
                {userName}
              </p>
              <p className="text-[0.75rem] text-ink-muted">
                {roleLabel} · {userEmail}
              </p>
            </div>
            <Link
              href="/"
              className="hidden rounded text-[0.8125rem] font-medium text-ink-muted transition-colors hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep sm:block"
            >
              Website
            </Link>
            <form action="/api/auth/logout" method="post">
              <button type="submit" className={buttonClass("secondary", "sm")}>
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="container-page py-10 md:py-14">{children}</main>

      <footer className="border-t border-line py-6">
        <div className="container-page flex flex-wrap items-center justify-between gap-2 text-[0.75rem] text-ink-muted">
          <p>© {new Date().getFullYear()} SriKeys Academy · Private portal</p>
          <p>Demo data is shown until real academy records are added.</p>
        </div>
      </footer>
    </div>
  );
}
