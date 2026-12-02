import Image from "next/image";
import { cn } from "@/lib/cn";

/** Square crop of the SriKeys emblem for headers and small placements. */
export function LogoMark({
  className,
  priority = false,
}: {
  className?: string;
  priority?: boolean;
}) {
  return (
    <span
      className={cn(
        "relative inline-block aspect-square overflow-hidden rounded-full",
        className,
      )}
    >
      <Image
        src="/srikeys-logo.webp"
        alt="SriKeys Academy emblem"
        fill
        priority={priority}
        sizes="120px"
        className="scale-[1.42] object-cover object-center"
      />
    </span>
  );
}

/**
 * Emblem plus wordmark.
 * `compact` is the standard lockup; `prominent` is the larger, more
 * ceremonial version used in the site header.
 */
export function LogoLockup({
  className,
  variant = "compact",
}: {
  className?: string;
  variant?: "compact" | "prominent";
}) {
  if (variant === "prominent") {
    return (
      <span className={cn("flex min-w-0 items-center gap-3", className)}>
        <span className="relative flex-none">
          <span
            aria-hidden
            className="absolute -inset-1.5 rounded-full bg-gradient-to-br from-sun/35 via-peach/30 to-transparent"
          />
          <LogoMark
            className="relative h-11 w-11 shadow-warm-sm ring-1 ring-brand/25 sm:h-12 sm:w-12"
            priority
          />
        </span>
        <span className="flex min-w-0 flex-col justify-center">
          <span className="brand-wordmark">SriKeys</span>
          <span className="mt-1.5 flex items-center gap-1.5">
            <span aria-hidden className="h-px w-3.5 flex-none bg-brand/50" />
            <span className="text-[0.6875rem] font-semibold uppercase leading-none tracking-[0.28em] text-brand-deep sm:text-[0.75rem]">
              Academy
            </span>
          </span>
        </span>
      </span>
    );
  }

  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <LogoMark className="h-11 w-11" priority />
      <span className="flex flex-col leading-none">
        <span className="font-display text-[1.375rem] font-semibold tracking-tight text-ink">
          SriKeys
        </span>
        <span className="type-label mt-1 text-[0.625rem] text-brand-deep">
          Academy
        </span>
      </span>
    </span>
  );
}

/** Full uploaded artwork, used for brand presentation boards. */
export function FullLogo({
  className,
  knockout = false,
}: {
  className?: string;
  knockout?: boolean;
}) {
  return (
    <Image
      src="/srikeys-logo.webp"
      alt="SriKeys Academy logo"
      width={1536}
      height={1024}
      className={cn("h-auto w-full", knockout && "logo-knockout", className)}
    />
  );
}
