"use client";

import Link from "next/link";
import { academy, enquiry, footerNav } from "@/lib/site";
import { buttonClass } from "@/components/ui/Button";
import { LogoLockup } from "./Logo";

type NavGroup = { title: string; links: { label: string; href: string }[] };

export function Footer({
  nav = footerNav,
  newsletter = true,
  legalLinks = true,
  showContact = false,
}: {
  nav?: NavGroup[];
  newsletter?: boolean;
  legalLinks?: boolean;
  showContact?: boolean;
}) {
  return (
    <footer className="border-t border-line bg-leaf/40">
      <div className="container-page py-14 md:py-16">
        <div className="grid gap-10 md:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div>
            <Link href="/" aria-label={`${academy.name} home`} className="inline-block rounded-lg">
              <LogoLockup />
            </Link>
            <p className="measure mt-4 text-[0.9375rem] leading-relaxed text-ink-muted">
              Online music education in Piano, Keyboard and Music Theory — built
              on musical excellence, creativity and the joy of playing.
            </p>

            {showContact && (
              <address className="mt-5 space-y-1.5 text-[0.875rem] not-italic text-ink-muted">
                <p>
                  <a
                    href={enquiry.mailto}
                    className="rounded transition-colors hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep"
                  >
                    {academy.email}
                  </a>
                </p>
                <p>
                  <a
                    href={enquiry.tel}
                    className="rounded transition-colors hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep"
                  >
                    {academy.phone}
                  </a>
                </p>
                <p>{academy.hours}</p>
                <p>{academy.address}</p>
                <p className="type-caption pt-1">
                  Contact details are placeholders pending confirmation.
                </p>
              </address>
            )}

            <div className="mt-5 flex gap-2">
              {["Instagram", "YouTube", "Facebook"].map((social) => (
                <a
                  key={social}
                  href="#"
                  aria-label={social}
                  title={`${social} — link to be supplied`}
                  className="grid h-10 w-10 place-items-center rounded-full border border-line bg-white/70 text-ink-muted transition-colors hover:border-brand hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep"
                >
                  <span aria-hidden className="text-[0.6875rem] font-bold">
                    {social.slice(0, 2)}
                  </span>
                </a>
              ))}
            </div>
          </div>

          {nav.map((group) => (
            <div key={group.title}>
              <h3 className="type-label text-ink">{group.title}</h3>
              <ul className="mt-4 space-y-2.5">
                {group.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="rounded text-[0.9375rem] text-ink-muted transition-colors hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {newsletter && (
          <div className="mt-12 flex flex-col gap-6 rounded-card border border-line bg-white/70 p-6 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="font-display text-[1.25rem] font-semibold text-ink">
                One practice tip a week, no spam.
              </p>
              <p className="type-caption mt-1">
                {academy.email} · {academy.phone}
              </p>
            </div>
            <form className="flex w-full max-w-sm gap-2" onSubmit={(e) => e.preventDefault()}>
              <label htmlFor="footer-email" className="sr-only">
                Email address
              </label>
              <input
                id="footer-email"
                type="email"
                placeholder="you@example.com"
                className="h-11 w-full rounded-input border border-line bg-white px-4 text-[0.9375rem] placeholder:text-ink-muted/70 focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15"
              />
              <button type="submit" className={buttonClass("primary", "md", "flex-none")}>
                Join
              </button>
            </form>
          </div>
        )}

        <div className="mt-8 flex flex-col gap-3 border-t border-line/80 pt-6 text-[0.8125rem] text-ink-muted md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} SriKeys Academy. All rights reserved.</p>
          {legalLinks ? (
            <div className="flex flex-wrap gap-5">
              {["Privacy", "Terms", "Refund policy", "Accessibility"].map((label) => (
                <a
                  key={label}
                  href="#"
                  title={`${label} — page to be published`}
                  className="rounded transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep"
                >
                  {label}
                </a>
              ))}
            </div>
          ) : (
            <p>Privacy, terms and accessibility policies will be published before launch.</p>
          )}
        </div>
      </div>
    </footer>
  );
}
