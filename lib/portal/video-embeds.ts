/**
 * Video URL validation.
 *
 * Only three sources are accepted: a YouTube video, a Vimeo video, or a
 * direct MP4/WebM file over HTTPS. The stored URL is always rebuilt from the
 * provider id, so an operational URL query string, a `javascript:` scheme or
 * an arbitrary third-party embed frame can never reach the page.
 */

export type VideoSource =
  | { provider: "youtube"; url: string; embedSrc: string }
  | { provider: "vimeo"; url: string; embedSrc: string }
  | { provider: "direct"; url: string };

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const VIMEO_ID = /^\d{6,12}$/;

function youtubeId(value: string): string | null {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;

  const host = url.hostname.replace(/^www\./, "");
  if (host === "youtu.be") {
    const id = url.pathname.split("/").filter(Boolean)[0] ?? "";
    return YOUTUBE_ID.test(id) ? id : null;
  }
  if (host !== "youtube.com" && host !== "youtube-nocookie.com" && host !== "m.youtube.com") {
    return null;
  }
  if (url.pathname === "/watch") {
    const id = url.searchParams.get("v") ?? "";
    return YOUTUBE_ID.test(id) ? id : null;
  }
  const parts = url.pathname.split("/").filter(Boolean);
  if (parts[0] === "embed" || parts[0] === "shorts" || parts[0] === "live") {
    const id = parts[1] ?? "";
    return YOUTUBE_ID.test(id) ? id : null;
  }
  return null;
}

function vimeoId(value: string): string | null {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  const host = url.hostname.replace(/^www\./, "");
  if (host === "vimeo.com") {
    const id = url.pathname.split("/").filter(Boolean)[0] ?? "";
    return VIMEO_ID.test(id) ? id : null;
  }
  if (host === "player.vimeo.com") {
    const parts = url.pathname.split("/").filter(Boolean);
    const id = parts[0] === "video" ? parts[1] ?? "" : "";
    return VIMEO_ID.test(id) ? id : null;
  }
  return null;
}

/** Returns a normalised source, or undefined when the URL is not allowed. */
export function parseVideoUrl(raw: string): VideoSource | undefined {
  const value = raw.trim();
  if (!value) return undefined;

  const youtube = youtubeId(value);
  if (youtube) {
    return {
      provider: "youtube",
      url: `https://www.youtube.com/watch?v=${youtube}`,
      embedSrc: `https://www.youtube-nocookie.com/embed/${youtube}`,
    };
  }

  const vimeo = vimeoId(value);
  if (vimeo) {
    return {
      provider: "vimeo",
      url: `https://vimeo.com/${vimeo}`,
      embedSrc: `https://player.vimeo.com/video/${vimeo}`,
    };
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return undefined;
  }
  if (url.protocol !== "https:") return undefined;
  if (!/\.(mp4|webm)$/i.test(url.pathname)) return undefined;
  return { provider: "direct", url: url.toString() };
}

/** Builds the embed frame address for a stored provider + URL pair. */
export function videoEmbedSrc(
  provider: string | null,
  url: string | null,
): string | undefined {
  if (!provider || !url) return undefined;
  if (provider === "youtube") {
    const id = youtubeId(url);
    return id ? `https://www.youtube-nocookie.com/embed/${id}` : undefined;
  }
  if (provider === "vimeo") {
    const id = vimeoId(url);
    return id ? `https://player.vimeo.com/video/${id}` : undefined;
  }
  return undefined;
}

/** True for an ordinary HTTPS reference link with no credentials. */
export function isSafeExternalUrl(raw: string): boolean {
  try {
    const url = new URL(raw.trim());
    return (
      url.protocol === "https:" &&
      url.username === "" &&
      url.password === "" &&
      url.hostname.includes(".") &&
      raw.trim().length <= 2000
    );
  } catch {
    return false;
  }
}
