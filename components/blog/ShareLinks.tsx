"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";

const buttonClass =
  "inline-flex h-10 items-center gap-2 rounded-pill border border-line bg-white px-4 text-[0.8125rem] font-semibold text-ink transition-colors hover:border-brand hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep";

/** Share actions for an article. Links resolve against the live page URL. */
export function ShareLinks({ title }: { title: string }) {
  const [status, setStatus] = useState("");

  const currentUrl = () =>
    typeof window === "undefined" ? "" : window.location.href;

  const share = (network: "whatsapp" | "x" | "facebook") => {
    const url = currentUrl();
    if (!url) return;
    const encodedUrl = encodeURIComponent(url);
    const encodedTitle = encodeURIComponent(title);
    const targets = {
      whatsapp: `https://wa.me/?text=${encodedTitle}%20${encodedUrl}`,
      x: `https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
    };
    window.open(targets[network], "_blank", "noopener,noreferrer");
  };

  const copy = async () => {
    const url = currentUrl();
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setStatus("Link copied to your clipboard.");
    } catch {
      setStatus("Copying is unavailable in this browser. Copy the address bar instead.");
    }
  };

  return (
    <div>
      <p className="type-label text-ink-muted">Share this article</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={copy} className={buttonClass}>
          <svg
            aria-hidden
            viewBox="0 0 20 20"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M8 11.5 12 8M8 8.5h-.5A3.5 3.5 0 0 0 4 12v.5A3.5 3.5 0 0 0 7.5 16H8M12 11.5h.5A3.5 3.5 0 0 0 16 8v-.5A3.5 3.5 0 0 0 12.5 4H12" />
          </svg>
          Copy link
        </button>
        <button
          type="button"
          onClick={() => share("whatsapp")}
          className={buttonClass}
        >
          WhatsApp
        </button>
        <button type="button" onClick={() => share("x")} className={buttonClass}>
          X
        </button>
        <button
          type="button"
          onClick={() => share("facebook")}
          className={cn(buttonClass, "hidden sm:inline-flex")}
        >
          Facebook
        </button>
      </div>
      <p role="status" aria-live="polite" className="type-caption mt-2 min-h-5">
        {status}
      </p>
    </div>
  );
}
