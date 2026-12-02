import { createHash, randomBytes } from "node:crypto";

/**
 * Invitation tokens.
 *
 * 32 random bytes (256 bits) as base64url. The token is returned to the caller
 * once so it can be put in a link or an email; the database stores only its
 * SHA-256 hash. A leaked database therefore contains no usable link.
 */

const TOKEN_BYTES = 32;

export function hashInvitationToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function createInvitationToken(): { token: string; hash: string } {
  const token = randomBytes(TOKEN_BYTES).toString("base64url");
  return { token, hash: hashInvitationToken(token) };
}

/** Tokens are base64url and bounded, so junk input is rejected before hashing. */
export function looksLikeInvitationToken(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length >= 32 &&
    value.length <= 128 &&
    /^[A-Za-z0-9_-]+$/.test(value)
  );
}
