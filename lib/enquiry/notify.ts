import type { EnquiryData } from "./validation";

/**
 * Academy notification for a new enquiry.
 *
 * The transport is a single HTTPS request, so no email SDK or dependency is
 * needed. It is configured entirely through environment variables and is
 * expected to target a Resend-compatible endpoint:
 *
 *   RESEND_API_KEY              provider API key (server only)
 *   ENQUIRY_NOTIFICATION_EMAIL  academy inbox that receives enquiries
 *   ENQUIRY_FROM_EMAIL          verified sender, e.g. "SriKeys <enquiries@…>"
 *
 * Optional:
 *   ENQUIRY_EMAIL_API_URL       overrides the provider endpoint
 *
 * Nothing here is enabled until those variables are set: with no credentials
 * the enquiry is still stored and `not_configured` is recorded, which is the
 * honest state rather than a pretend success.
 */

const DEFAULT_ENDPOINT = "https://api.resend.com/emails";
const TIMEOUT_MS = 8000;

export type EmailOutcome =
  | { status: "sent" }
  | { status: "not_configured"; reason: string }
  | { status: "failed"; error: string };

export type NotificationConfig = {
  endpoint: string;
  apiKey?: string;
  to?: string;
  from?: string;
  missing: string[];
};

/** Reads configuration at call time so changes need no rebuild. */
export function notificationConfig(): NotificationConfig {
  const apiKey = process.env.RESEND_API_KEY?.trim() || undefined;
  const to = process.env.ENQUIRY_NOTIFICATION_EMAIL?.trim() || undefined;
  const from = process.env.ENQUIRY_FROM_EMAIL?.trim() || undefined;

  const missing: string[] = [];
  if (!apiKey) missing.push("RESEND_API_KEY");
  if (!to) missing.push("ENQUIRY_NOTIFICATION_EMAIL");
  if (!from) missing.push("ENQUIRY_FROM_EMAIL");

  return {
    endpoint: process.env.ENQUIRY_EMAIL_API_URL?.trim() || DEFAULT_ENDPOINT,
    apiKey,
    to,
    from,
    missing,
  };
}

function bodyText(data: EnquiryData, reference: string): string {
  return [
    `New enquiry from the SriKeys Academy website.`,
    ``,
    `Reference: ${reference}`,
    `Programme of interest: ${data.course}`,
    ``,
    `Parent / guardian: ${data.guardianName}`,
    `Student: ${data.studentName} (age ${data.studentAge})`,
    `Email: ${data.email}`,
    `Phone: ${data.phone}`,
    `Previous musical experience: ${data.experience || "Not provided"}`,
    ``,
    `Additional message:`,
    data.message || "Not provided",
    ``,
    `Reply to this email to answer the family directly.`,
  ].join("\n");
}

/**
 * Sends the academy notification. Never throws: the caller stores the enquiry
 * first and only records the returned outcome.
 */
export async function sendEnquiryNotification(
  data: EnquiryData,
  reference: string,
): Promise<EmailOutcome> {
  const config = notificationConfig();

  if (config.missing.length > 0) {
    // Names only — no enquiry contents, no partial credentials.
    console.warn(
      `[enquiry] email notification not configured (missing: ${config.missing.join(", ")}). ` +
        `Enquiry ${reference} was stored and needs manual attention.`,
    );
    return {
      status: "not_configured",
      reason: `Missing ${config.missing.join(", ")}`,
    };
  }

  try {
    const response = await fetch(config.endpoint, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        from: config.from,
        to: [config.to],
        reply_to: data.email,
        subject: `New enquiry — ${data.course} (${data.studentName})`,
        text: bodyText(data, reference),
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (!response.ok) {
      // The status code is diagnostic enough; the provider body can echo the
      // family's address back into logs, so it is deliberately not stored.
      return { status: "failed", error: `Provider responded ${response.status}` };
    }

    return { status: "sent" };
  } catch (error) {
    const name =
      error instanceof Error && error.name === "TimeoutError"
        ? "Provider request timed out"
        : "Provider request failed";
    return { status: "failed", error: name };
  }
}
