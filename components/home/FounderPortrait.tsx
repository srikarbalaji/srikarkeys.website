import { LogoMark } from "@/components/site/Logo";

/** Clearly labelled founder portrait placeholder — no portrait has been invented. */
export function FounderPortrait() {
  return (
    <div>
      <div className="paper relative aspect-[4/5] overflow-hidden rounded-[28px_28px_28px_6px] border border-line bg-peach/40">
        <div className="absolute inset-0 grid place-items-center p-8 text-center">
          <div>
            <LogoMark className="mx-auto h-20 w-20" />
            <p className="mt-5 font-hand text-[1.5rem] text-brand-deep">
              Founder portrait
            </p>
            <p className="type-caption mt-1">Photograph to be supplied</p>
          </div>
        </div>
      </div>
      <p className="type-caption mt-3">
        Placeholder — no portrait has been invented for the website.
      </p>
    </div>
  );
}
