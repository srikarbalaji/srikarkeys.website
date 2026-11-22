/**
 * Meeting links are supplied by the teacher; the academy never creates rooms.
 * Only https links on known providers are accepted, so a stored link cannot be
 * a javascript: URL or an arbitrary redirect.
 */

const providers: Array<{ provider: string; hosts: string[] }> = [
  { provider: "Google Meet", hosts: ["meet.google.com"] },
  { provider: "Zoom", hosts: ["zoom.us"] },
  { provider: "Microsoft Teams", hosts: ["teams.microsoft.com", "teams.live.com"] },
  { provider: "Whereby", hosts: ["whereby.com"] },
  { provider: "Jitsi", hosts: ["meet.jit.si"] },
];

export type MeetingLinkResult =
  | { ok: true; url: string; provider: string }
  | { ok: false; error: string };

export function validateMeetingUrl(raw: string): MeetingLinkResult {
  const value = raw.trim();
  if (!value) return { ok: false, error: "Enter a meeting link." };

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return { ok: false, error: "That is not a valid URL." };
  }

  if (parsed.protocol !== "https:") {
    return { ok: false, error: "Meeting links must start with https://" };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: "Meeting links cannot contain credentials." };
  }

  const host = parsed.hostname.toLowerCase();
  const match = providers.find((entry) =>
    entry.hosts.some(
      (allowed) => host === allowed || host.endsWith(`.${allowed}`),
    ),
  );

  if (!match) {
    return {
      ok: false,
      error:
        "Use a Google Meet, Zoom, Microsoft Teams, Whereby or Jitsi link.",
    };
  }

  return { ok: true, url: parsed.toString(), provider: match.provider };
}
