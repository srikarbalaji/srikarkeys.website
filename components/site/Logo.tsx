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

/** Emblem plus wordmark, the standard horizontal lockup. */
export function LogoLockup({ className }: { className?: string }) {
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
