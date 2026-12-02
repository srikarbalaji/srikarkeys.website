import { videoEmbedSrc } from "@/lib/portal/video-embeds";

/**
 * The single media renderer for library items in the portals.
 *
 * Uploaded files stream through the authenticated download route, YouTube and
 * Vimeo play in a sandboxed frame built from a validated provider id, and a
 * direct MP4/WebM URL plays in the native player. Anything else shows an
 * explicit empty state instead of an arbitrary embed.
 */
export function LibraryMedia({
  item,
}: {
  item: {
    title: string;
    kind: string;
    fileId: string | null;
    url: string | null;
    videoProvider: string | null;
    thumbnailFileId: string | null;
  };
}) {
  const poster = item.thumbnailFileId
    ? `/api/portal/files/${item.thumbnailFileId}`
    : undefined;

  if (item.kind === "video") {
    if (item.fileId) {
      return (
        <video
          controls
          preload="metadata"
          playsInline
          poster={poster}
          className="aspect-video w-full bg-ink"
          src={`/api/portal/files/${item.fileId}`}
        >
          Your browser cannot play this video.{" "}
          <a href={`/api/portal/files/${item.fileId}?download=1`}>Download it instead</a>.
        </video>
      );
    }

    const embed = videoEmbedSrc(item.videoProvider, item.url);
    if (embed) {
      return (
        <div className="aspect-video w-full">
          <iframe
            src={embed}
            title={item.title}
            className="h-full w-full"
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
            sandbox="allow-scripts allow-same-origin allow-presentation"
          />
        </div>
      );
    }

    if (item.url) {
      return (
        <video
          controls
          preload="metadata"
          playsInline
          poster={poster}
          className="aspect-video w-full bg-ink"
          src={item.url}
        >
          Your browser cannot play this video.{" "}
          <a href={item.url} target="_blank" rel="noopener noreferrer">
            Open it directly
          </a>
          .
        </video>
      );
    }

    return (
      <div className="grid aspect-video place-items-center px-6 text-center text-[0.875rem] text-cream/80">
        The file for this video has not been attached yet.
      </div>
    );
  }

  if (item.kind === "pdf" && item.fileId) {
    return (
      <iframe
        src={`/api/portal/files/${item.fileId}`}
        title={item.title}
        className="h-[32rem] w-full bg-white"
      />
    );
  }

  return (
    <div className="grid min-h-32 place-items-center gap-2 px-6 py-8 text-center text-[0.875rem] text-ink-muted">
      <p>
        {item.url
          ? "This item opens on an external site."
          : "The file for this resource has not been attached yet."}
      </p>
      {item.url && (
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex rounded-pill bg-brand px-4 py-2 text-[0.8125rem] font-semibold text-white hover:bg-brand-deep"
        >
          Open link
        </a>
      )}
    </div>
  );
}
