import Image from "next/image";
import type { ArticleBlock } from "@/lib/blog";
import { cn } from "@/lib/cn";

/** Renders the ordered content blocks of a journal article. */
export function ArticleBody({ blocks }: { blocks: ArticleBlock[] }) {
  return (
    <div>
      {blocks.map((block, index) => {
        switch (block.type) {
          case "heading":
            return block.level === 2 ? (
              <h2 key={index} className="type-h2 mt-12 first:mt-0">
                {block.text}
              </h2>
            ) : (
              <h3 key={index} className="type-h3 mt-9">
                {block.text}
              </h3>
            );

          case "paragraph":
            return (
              <p key={index} className="mt-5 text-[1.0625rem] leading-[1.78] text-ink-muted">
                {block.text}
              </p>
            );

          case "logoPair":
            return (
              <figure key={index} className="mt-9">
                <div className="grid gap-4 sm:grid-cols-2">
                  {block.logos.map((logo) => (
                    <div
                      key={logo.name}
                      className="flex flex-col items-center justify-center gap-4 rounded-image border border-line bg-white px-6 py-7"
                    >
                      <Image
                        src={logo.src}
                        alt={logo.alt}
                        width={logo.width}
                        height={logo.height}
                        sizes="(min-width: 640px) 340px, 100vw"
                        className={cn("h-auto w-auto max-w-full object-contain", logo.heightClass)}
                      />
                      <p className="type-caption text-center">{logo.name}</p>
                    </div>
                  ))}
                </div>
                {block.caption && (
                  <figcaption className="type-caption mt-3">{block.caption}</figcaption>
                )}
              </figure>
            );

          case "quote":
            return (
              <figure
                key={index}
                className="mt-8 rounded-card border border-line bg-peach/40 p-6 md:p-7"
              >
                <blockquote className="font-display text-[1.25rem] leading-[1.45] text-ink">
                  “{block.text}”
                </blockquote>
                {block.attribution && (
                  <figcaption className="type-caption mt-3">
                    {block.attribution}
                  </figcaption>
                )}
              </figure>
            );

          case "list": {
            const ListTag = block.ordered ? "ol" : "ul";
            return (
              <ListTag key={index} className="mt-5 space-y-2.5">
                {block.items.map((item) => (
                  <li
                    key={item}
                    className="flex gap-3 text-[1.0625rem] leading-[1.7] text-ink-muted"
                  >
                    <span
                      aria-hidden
                      className="mt-[0.65rem] h-1.5 w-1.5 flex-none rounded-full bg-brand"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ListTag>
            );
          }

          case "image":
            return (
              <figure key={index} className="mt-9">
                <div className="relative overflow-hidden rounded-image border border-line bg-cream">
                  <Image
                    src={block.src}
                    alt={block.alt}
                    width={1200}
                    height={800}
                    sizes="(min-width: 1024px) 760px, 100vw"
                    className="aspect-[3/2] w-full object-cover"
                  />
                </div>
                {block.caption && (
                  <figcaption className="type-caption mt-2">
                    {block.caption}
                  </figcaption>
                )}
              </figure>
            );

          default:
            return null;
        }
      })}
    </div>
  );
}
