import { siteUrl } from "@/lib/site";

/**
 * Absolute invitation link.
 *
 * The origin comes from configuration, never from the request Host, so a
 * forged Host header cannot produce a link that points at another server.
 * Development falls back to the local preview origin so copy-link is usable
 * before a public domain is configured.
 */
export function invitationBaseUrl(): string {
  const configured =
    process.env.INVITATION_BASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_SITE_URL?.trim();

  const base =
    configured ||
    (process.env.NODE_ENV === "production" ? siteUrl : "http://localhost:3000");

  return base.replace(/\/+$/, "");
}

export function invitationLink(token: string): string {
  return `${invitationBaseUrl()}/invite/${token}`;
}
