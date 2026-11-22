"use client";

import { useEffect, useState } from "react";
import { whatsapp } from "@/lib/site";
import { cn } from "@/lib/cn";

/**
 * Floating WhatsApp contact button for the public website.
 * Rendered by PageShell only, so it never appears inside the authenticated
 * student/parent or teacher portals.
 */
export function WhatsAppButton() {
  const [ready, setReady] = useState(false);
  const [showLabel, setShowLabel] = useState(false);

  // Fade in after mount, then stay pinned while the page scrolls.
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setReady(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  return (
    <div
      className={cn(
        "fixed right-4 z-30 transition-all duration-300 sm:right-6",
        ready ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0",
      )}
      style={{ bottom: "max(1rem, env(safe-area-inset-bottom, 0px))" }}
    >
      <div className="flex items-center justify-end gap-2">
        <span
          id="whatsapp-tooltip"
          aria-hidden={!showLabel}
          className={cn(
            "pointer-events-none hidden select-none whitespace-nowrap rounded-pill border border-line bg-white px-3.5 py-2 text-[0.8125rem] font-semibold text-ink shadow-warm-sm transition-all duration-200 sm:block",
            showLabel
              ? "translate-x-0 opacity-100"
              : "translate-x-2 opacity-0",
          )}
        >
          {whatsapp.label}
        </span>

        <a
          href={whatsapp.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${whatsapp.label} on WhatsApp`}
          aria-describedby="whatsapp-tooltip"
          title={`${whatsapp.label} · ${whatsapp.display}`}
          onMouseEnter={() => setShowLabel(true)}
          onMouseLeave={() => setShowLabel(false)}
          onFocus={() => setShowLabel(true)}
          onBlur={() => setShowLabel(false)}
          className="group grid h-14 w-14 place-items-center rounded-full bg-whatsapp text-white shadow-warm transition-all duration-200 ease-out hover:-translate-y-0.5 hover:bg-whatsapp-deep hover:shadow-warm-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-whatsapp-deep focus-visible:ring-offset-2 focus-visible:ring-offset-cream active:translate-y-0 motion-reduce:transition-none"
        >
          <svg
            aria-hidden
            viewBox="0 0 32 32"
            fill="currentColor"
            className="h-7 w-7 transition-transform duration-200 ease-out group-hover:scale-110 motion-reduce:transition-none"
          >
            <path d="M16.04 3C9.4 3 4 8.4 4 15.04c0 2.12.55 4.19 1.6 6.01L4 29l8.13-1.55a12 12 0 0 0 3.9.65h.01c6.64 0 12.04-5.4 12.04-12.04S22.68 3 16.04 3Zm0 22.8h-.01a9.9 9.9 0 0 1-3.52-.66l-.25-.1-3.72.71.72-3.6-.16-.26a9.85 9.85 0 0 1-1.5-5.25c0-5.45 4.44-9.88 9.9-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.9 6.99c0 5.45-4.44 9.88-9.9 9.88Zm5.42-7.4c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.48-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.14-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.42-.07-.13-.27-.2-.57-.35Z" />
          </svg>
        </a>
      </div>
    </div>
  );
}
