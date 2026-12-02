"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { academy, primaryNav } from "@/lib/site";
import { cn } from "@/lib/cn";
import { buttonClass } from "@/components/ui/Button";
import { LogoLockup } from "./Logo";

type NavItem = { label: string; href: string };

export function Header({
  floating = false,
  items = primaryNav,
  homeHref = "#",
  ctaLabel = "Book a Free Trial",
  ctaHref = "#",
  ctaSize = "sm",
  showPortal = true,
  portalHref = "/login",
}: {
  floating?: boolean;
  items?: NavItem[];
  homeHref?: string;
  ctaLabel?: string;
  ctaHref?: string;
  ctaSize?: "sm" | "md" | "lg";
  showPortal?: boolean;
  portalHref?: string;
}) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  /** True only for real page routes, so placeholder preview links never light up. */
  const isCurrent = (href: string) => {
    if (!href.startsWith("/")) return false;
    const path = href.split("#")[0];
    if (path === "/") return pathname === "/";
    return pathname === path || pathname.startsWith(`${path}/`);
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full transition-all duration-300",
        scrolled
          ? "border-b border-line bg-cream/95 backdrop-blur-md shadow-warm-sm"
          : floating
            ? "bg-transparent"
            : "border-b border-transparent bg-cream/80 backdrop-blur-sm",
      )}
    >
      <div className="container-page flex h-[4.5rem] items-center justify-between gap-4">
        <Link
          href={homeHref}
          aria-label={`${academy.name} home`}
          className="flex-none rounded-lg py-1"
        >
          <LogoLockup variant="prominent" />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-0.5 lg:flex">
          {items.map((item) => {
            const current = isCurrent(item.href);
            return (
              <Link
                key={item.label}
                href={item.href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "rounded-pill px-2 py-2 text-[0.8125rem] font-medium text-ink-muted transition-colors duration-200 hover:bg-peach/50 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep xl:px-3 xl:text-[0.875rem]",
                  current && "bg-peach/60 text-ink",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden flex-none items-center gap-2 lg:flex">
          {showPortal && (
            <Link
              href={portalHref}
              aria-label="Login / Portal"
              className="inline-flex h-9 items-center gap-1.5 rounded-pill border border-line bg-white/70 px-3 text-[0.8125rem] font-semibold text-ink transition-colors duration-200 hover:border-brand hover:bg-white hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep"
            >
              <svg
                aria-hidden
                viewBox="0 0 20 20"
                className="h-4 w-4 text-brand-deep"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="10" cy="6.8" r="3.3" />
                <path d="M3.9 16.8c0-3 2.7-4.9 6.1-4.9s6.1 1.9 6.1 4.9" />
              </svg>
              <span className="xl:hidden">Login</span>
              <span className="hidden xl:inline">Login / Portal</span>
            </Link>
          )}
          <Link href={ctaHref} className={buttonClass("primary", ctaSize)}>
            {ctaLabel}
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? "Close menu" : "Open menu"}
          className="grid h-11 w-11 flex-none place-items-center rounded-full border border-line bg-white text-ink shadow-warm-sm transition-colors hover:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep lg:hidden"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            {open ? (
              <path d="m6 6 12 12M18 6 6 18" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" />
            )}
          </svg>
        </button>
      </div>

      {/* Mobile navigation sheet */}
      <div
        id="mobile-nav"
        inert={!open}
        className={cn(
          "fixed inset-x-0 top-[4.5rem] z-40 origin-top overflow-y-auto border-t border-line bg-cream/98 backdrop-blur-md transition-all duration-300 lg:hidden",
          open
            ? "pointer-events-auto max-h-[calc(100dvh-4.5rem)] opacity-100"
            : "pointer-events-none max-h-0 opacity-0",
        )}
      >
        <nav aria-label="Mobile" className="container-page flex flex-col gap-1 py-6">
          {items.map((item) => {
            const current = isCurrent(item.href);
            return (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setOpen(false)}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "rounded-2xl px-3 py-3 font-display text-[1.375rem] font-semibold text-ink transition-colors hover:bg-peach/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep",
                  current && "bg-peach/50",
                )}
              >
                {item.label}
              </Link>
            );
          })}
          <div className="mt-4 flex flex-col gap-2.5 border-t border-line pt-5">
            <Link
              href={ctaHref}
              className={buttonClass("primary", "lg")}
              onClick={() => setOpen(false)}
            >
              {ctaLabel}
            </Link>
            {showPortal && (
              <Link
                href={portalHref}
                className={buttonClass("secondary", "lg")}
                onClick={() => setOpen(false)}
              >
                Login / Portal
              </Link>
            )}
          </div>
          <p className="mt-4 text-center text-[0.8125rem] text-ink-muted">
            {academy.phone} · {academy.hours}
          </p>
        </nav>
      </div>
    </header>
  );
}
