import { academy } from "@/lib/site";
import type { InvitationKind } from "./store";

/**
 * Invitation email delivery.
 *
 * Reuses the same provider shape as public enquiry notifications: one HTTPS
 * request, configured entirely by environment variables. Nothing here is
 * enabled until credentials and a verified sender are provided — the copy-link
 * path works regardless.
 *
 *   RESEND_API_KEY              provider key (server only)
 *   INVITATION_FROM_EMAIL       verified sender, e.g. "SriKeys Academy <no-reply@…>"
 *   INVITATION_REPLY_TO         defaults to the academy Gmail address
 *   INVITATION_EMAIL_API_URL    optional provider endpoint override
 *
 * A Gmail address cannot be a verified *sender* with providers such as Resend;
 * it is used as the reply-to, which is what families should see.
 */

const DEFAULT_ENDPOINT = "https://api.resend.com/emails";
const TIMEOUT_MS = 8000;

export type InvitationEmailOutcome =
  | { status: "sent" }
  | { status: "not_configured"; reason: string }
  | { status: "failed"; error: string };

export function invitationEmailConfig() {
  const apiKey = process.env.RESEND_API_KEY?.trim() || undefined;
  const from =
    process.env.INVITATION_FROM_EMAIL?.trim() ||
    process.env.ENQUIRY_FROM_EMAIL?.trim() ||
    undefined;
  const replyTo =
    process.env.INVITATION_REPLY_TO?.trim() || academy.email;

  const missing: string[] = [];
  if (!apiKey) missing.push("RESEND_API_KEY");
  if (!from) missing.push("INVITATION_FROM_EMAIL");

  return {
    endpoint:
      process.env.INVITATION_EMAIL_API_URL?.trim() ||
      process.env.ENQUIRY_EMAIL_API_URL?.trim() ||
      DEFAULT_ENDPOINT,
    apiKey,
    from,
    replyTo,
    missing,
  };
}

function subjectFor(kind: InvitationKind): string {
  if (kind === "reset") return "Reset your SriKeys Academy password";
  if (kind === "teacher") return "Your SriKeys Academy teacher account";
  if (kind === "parent") return "Your SriKeys Academy parent account";
  return "Your SriKeys Academy student account";
}

function bodyFor(input: {
  name: string;
  kind: InvitationKind;
  url: string;
  expiresAt: string;
}): { text: string; html: string } {
  const expiry = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(input.expiresAt));

  const purpose =
    input.kind === "reset"
      ? "to choose a new password"
      : "to set your password and activate your account";

  const text = [
    `Hello ${input.name},`,
    "",
    input.kind === "reset"
      ? "SriKeys Academy has issued a password reset link for your account."
      : "SriKeys Academy has created a portal account for you.",
    "",
    `Open this private link ${purpose}:`,
    input.url,
    "",
    `The link can be used once and expires on ${expiry}.`,
    "If you were not expecting this message, please contact the academy and do not use the link.",
    "",
    `SriKeys Academy · ${academy.email} · ${academy.phone}`,
  ].join("\n");

  const escape = (value: string) =>
    value
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const html = `<!doctype html>
<html><body style="margin:0;padding:24px;background:#faf6ef;font-family:Helvetica,Arial,sans-serif;color:#2b241d;">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e7ddcd;border-radius:16px;padding:28px;">
    <p style="margin:0;font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#a35a1f;">SriKeys Academy</p>
    <h1 style="margin:12px 0 0;font-size:22px;line-height:1.25;">${escape(subjectFor(input.kind))}</h1>
    <p style="margin:16px 0 0;font-size:15px;line-height:1.6;">Hello ${escape(input.name)},</p>
    <p style="margin:8px 0 0;font-size:15px;line-height:1.6;">
      ${
        input.kind === "reset"
          ? "A password reset link has been issued for your account."
          : "A portal account has been created for you."
      }
    </p>
    <p style="margin:20px 0 0;">
      <a href="${escape(input.url)}" style="display:inline-block;background:#f07a24;color:#221a12;font-weight:700;text-decoration:none;padding:12px 20px;border-radius:999px;">${
        input.kind === "reset" ? "Choose a new password" : "Set up your account"
      }</a>
    </p>
    <p style="margin:18px 0 0;font-size:13px;line-height:1.6;color:#6b6158;">
      The link can be used once and expires on ${escape(expiry)}. If the button does not work, copy this address into your browser:
    </p>
    <p style="margin:8px 0 0;font-size:12px;line-height:1.6;word-break:break-all;color:#6b6158;">${escape(input.url)}</p>
    <p style="margin:18px 0 0;font-size:12px;line-height:1.6;color:#6b6158;">
      If you were not expecting this message, contact the academy and do not use the link.
    </p>
    <p style="margin:18px 0 0;font-size:12px;line-height:1.6;color:#6b6158;">
      SriKeys Academy · ${escape(academy.email)} · ${escape(academy.phone)}
    </p>
  </div>
</body></html>`;

  return { text, html };
}

export async function sendInvitationEmail(input: {
  to: string;
  name: string;
  kind: InvitationKind;
  url: string;
  expiresAt: string;
}): Promise<InvitationEmailOutcome> {
  const config = invitationEmailConfig();

  if (config.missing.length > 0 || !config.apiKey || !config.from) {
    return {
      status: "not_configured",
      reason: `Missing ${config.missing.join(", ") || "email configuration"}`,
    };
  }

  const { text, html } = bodyFor(input);

  try {
    const response = await fetch(config.endpoint, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        from: config.from,
        to: [input.to],
        reply_to: config.replyTo,
        subject: subjectFor(input.kind),
        text,
        html,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (!response.ok) {
      return { status: "failed", error: `Provider responded ${response.status}` };
    }
    return { status: "sent" };
  } catch (error) {
    return {
      status: "failed",
      error:
        error instanceof Error && error.name === "TimeoutError"
          ? "Provider request timed out"
          : "Provider request failed",
    };
  }
}
