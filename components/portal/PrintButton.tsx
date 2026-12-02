"use client";

import { buttonClass } from "@/components/ui/Button";

/** Opens the browser print dialog, where the user can save the page as PDF. */
export function PrintButton({
  label = "Print / save as PDF",
  variant = "primary",
}: {
  label?: string;
  variant?: "primary" | "secondary";
}) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className={buttonClass(variant, "sm")}
    >
      {label}
    </button>
  );
}
