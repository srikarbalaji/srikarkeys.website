import { NextResponse } from "next/server";
import { clientKey, isSameOrigin } from "@/lib/request";
import { checkEnquiryRate } from "@/lib/enquiry/rate-limit";
import { sendEnquiryNotification } from "@/lib/enquiry/notify";
import {
  findRecentDuplicate,
  insertEnquiry,
  recordEmailResult,
} from "@/lib/enquiry/store";
import { clean, validateEnquiry, type EnquiryDraft } from "@/lib/enquiry/validation";

/**
 * POST /api/enquiry — accepts a public enquiry.
 *
 * Order of checks: same-origin, content type, rate limit, body size, shape,
 * honeypot, validation, duplicate suppression, storage, notification.
 * Storage always happens before the academy is notified, and an email failure
 * never turns a stored enquiry into an error for the visitor.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 16 * 1024;

function json(
  body: Record<string, unknown>,
  status: number,
  headers: Record<string, string> = {},
) {
  return NextResponse.json(body, {
    status,
    headers: { "cache-control": "no-store", ...headers },
  });
}

/** Accepts only primitives; anything else becomes an empty string. */
function text(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
}

function draftFrom(body: Record<string, unknown>): EnquiryDraft {
  return {
    guardianName: text(body.guardianName),
    studentName: text(body.studentName),
    email: text(body.email),
    phone: text(body.phone),
    studentAge: text(body.studentAge),
    course: text(body.course),
    experience: text(body.experience),
    message: text(body.message),
  };
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return json(
      { ok: false, message: "This request could not be verified. Please reload the page and try again." },
      403,
    );
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return json({ ok: false, message: "Unsupported request format." }, 415);
  }

  const rate = checkEnquiryRate(clientKey(request));
  if (!rate.allowed) {
    return json(
      {
        ok: false,
        message:
          "Too many enquiries have been sent from this connection. Please wait a few minutes, email the academy, or call us instead.",
      },
      429,
      { "retry-after": String(rate.retryAfterSeconds) },
    );
  }

  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) {
      return json({ ok: false, message: "That enquiry is too long to send." }, 413);
    }
    body = JSON.parse(raw);
  } catch {
    return json({ ok: false, message: "We could not read that submission." }, 400);
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return json({ ok: false, message: "We could not read that submission." }, 400);
  }

  const record = body as Record<string, unknown>;

  // Honeypot: a field hidden from people. Bots fill it in. Answer normally so
  // the bot learns nothing, but store nothing.
  if (clean(record.website).length > 0) {
    console.warn("[enquiry] discarded a submission that filled the honeypot");
    return json({ ok: true, duplicate: false }, 201);
  }

  const result = validateEnquiry(draftFrom(record));
  if (!result.ok) {
    return json(
      {
        ok: false,
        message: "Please check the highlighted fields and send again.",
        errors: result.errors,
      },
      422,
    );
  }

  const data = result.data;

  try {
    const duplicate = findRecentDuplicate(data.email, data.studentName);
    if (duplicate) {
      return json({ ok: true, duplicate: true, id: duplicate.id }, 200);
    }

    // Store first. Nothing below this line can lose the enquiry.
    const stored = insertEnquiry(data, { source: "contact-page" });

    const reference = stored.id.slice(0, 8);
    const outcome = await sendEnquiryNotification(data, reference);

    if (outcome.status !== "sent") {
      recordEmailResult(
        stored.id,
        outcome.status,
        outcome.status === "failed" ? outcome.error : outcome.reason,
      );
    } else {
      recordEmailResult(stored.id, "sent");
    }

    return json({ ok: true, duplicate: false, id: stored.id }, 201);
  } catch (error) {
    // Deliberately generic for the visitor, and no submission contents in logs.
    console.error(
      "[enquiry] could not store a submission:",
      error instanceof Error ? error.name : "unknown error",
    );
    return json(
      {
        ok: false,
        message:
          "Something went wrong while saving your enquiry. Please try again, or email the academy directly.",
      },
      500,
    );
  }
}
