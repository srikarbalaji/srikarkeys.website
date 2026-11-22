"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { Button } from "./Button";

export function Modal({
  triggerLabel = "Open modal",
  title,
  children,
}: {
  triggerLabel?: string;
  title: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        {triggerLabel}
      </Button>
      <dialog
        ref={ref}
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === ref.current) setOpen(false);
        }}
        aria-labelledby="modal-title"
        className="w-[min(28rem,calc(100vw-2rem))] rounded-card border border-line bg-white p-0 text-ink shadow-warm-lg backdrop:bg-ink/40 backdrop:backdrop-blur-sm"
      >
        <div className="flex items-start justify-between gap-6 border-b border-line px-6 py-5">
          <h3 id="modal-title" className="type-h4">
            {title}
          </h3>
          <button
            onClick={() => setOpen(false)}
            aria-label="Close dialog"
            className="grid h-8 w-8 flex-none place-items-center rounded-full text-ink-muted transition-colors hover:bg-cream hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep"
          >
            <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="m5 5 10 10M15 5 5 15" />
            </svg>
          </button>
        </div>
        <div className="px-6 py-5 text-[0.9375rem] leading-relaxed text-ink-muted">
          {children}
        </div>
        <div className="flex justify-end gap-2 border-t border-line bg-cream/60 px-6 py-4">
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={() => setOpen(false)}>Confirm</Button>
        </div>
      </dialog>
    </>
  );
}

export function Dropdown({
  label,
  items,
  className,
}: {
  label: string;
  items: string[];
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  return (
    <div ref={wrapRef} className={cn("relative inline-block", className)}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-11 items-center gap-2 rounded-pill border border-line bg-white px-5 text-[0.875rem] font-semibold text-ink shadow-warm-sm transition-colors hover:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep focus-visible:ring-offset-2"
      >
        {label}
        <svg viewBox="0 0 20 20" className={cn("h-3.5 w-3.5 transition-transform duration-200", open && "rotate-180")} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M5 7.5 10 12.5 15 7.5" />
        </svg>
      </button>
      {open && (
        <div
          role="menu"
          className="absolute left-0 top-[calc(100%+0.5rem)] z-20 w-56 overflow-hidden rounded-2xl border border-line bg-white p-1.5 shadow-warm"
        >
          {items.map((item) => (
            <button
              key={item}
              role="menuitem"
              onClick={() => setOpen(false)}
              className="block w-full rounded-xl px-3 py-2 text-left text-[0.875rem] text-ink-muted transition-colors hover:bg-cream hover:text-ink focus-visible:bg-cream focus-visible:text-ink focus-visible:outline-none"
            >
              {item}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
