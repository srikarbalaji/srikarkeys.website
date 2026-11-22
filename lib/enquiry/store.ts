import { randomUUID } from "node:crypto";
import { one, run } from "@/lib/db";
import type { EnquiryData } from "./validation";

/**
 * Storage for public enquiries.
 *
 * Enquiries are written here and nowhere else. They are never returned by a
 * public route: reading them belongs to the future admin dashboard, which will
 * sit behind an admin session check.
 */

export type EmailStatus = "pending" | "sent" | "failed" | "not_configured";

/** Identical details inside this window are treated as one accidental resend. */
const DUPLICATE_WINDOW_MS = 2 * 60 * 1000;

export type StoredEnquiry = {
  id: string;
  createdAt: string;
};

/** Finds an enquiry with the same email and student name submitted just now. */
export function findRecentDuplicate(
  email: string,
  studentName: string,
  now = Date.now(),
): StoredEnquiry | undefined {
  const since = new Date(now - DUPLICATE_WINDOW_MS).toISOString();

  const row = one<{ id: string; created_at: string }>(
    `SELECT id, created_at
       FROM enquiries
      WHERE email = ? AND student_name = ? AND created_at >= ?
      ORDER BY created_at DESC
      LIMIT 1`,
    email,
    studentName,
    since,
  );

  return row ? { id: row.id, createdAt: row.created_at } : undefined;
}

export function insertEnquiry(
  data: EnquiryData,
  options: { source?: string; emailStatus?: EmailStatus } = {},
): StoredEnquiry {
  const id = randomUUID();
  const createdAt = new Date().toISOString();

  run(
    `INSERT INTO enquiries (
       id, guardian_name, student_name, email, phone, student_age, course,
       experience, message, status, email_status, source, created_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?, ?, ?)`,
    id,
    data.guardianName,
    data.studentName,
    data.email,
    data.phone,
    data.studentAge,
    data.course,
    data.experience || null,
    data.message || null,
    options.emailStatus ?? "pending",
    options.source ?? "contact-page",
    createdAt,
  );

  return { id, createdAt };
}

/**
 * Records the notification outcome separately from the enquiry itself, so a
 * provider outage never changes the fact that the enquiry was received.
 * `error` is a short diagnostic, never the enquiry contents.
 */
export function recordEmailResult(
  enquiryId: string,
  status: EmailStatus,
  error?: string | null,
): void {
  run(
    `UPDATE enquiries
        SET email_status = ?, email_error = ?, updated_at = ?
      WHERE id = ?`,
    status,
    error ? error.slice(0, 300) : null,
    new Date().toISOString(),
    enquiryId,
  );
}
