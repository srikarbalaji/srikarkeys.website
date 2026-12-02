import { one } from "@/lib/db";

/**
 * Read query for the administrator's own profile.
 *
 * Only fields the account owner may see are selected; the password hash is
 * never read here.
 */
export type AdminProfile = {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: string;
  createdAt: string;
  updatedAt: string | null;
  lastLoginAt: string | null;
  deactivatedAt: string | null;
  notificationEmail: number;
  notificationInApp: number;
};

export function adminProfile(userId: string): AdminProfile | undefined {
  return one<AdminProfile>(
    `SELECT id, email, full_name AS fullName, phone, role,
            created_at AS createdAt, updated_at AS updatedAt,
            last_login_at AS lastLoginAt, deactivated_at AS deactivatedAt,
            notification_email AS notificationEmail,
            notification_in_app AS notificationInApp
       FROM users
      WHERE id = ? AND role = 'admin'`,
    userId,
  );
}

/** Users are normalised this way everywhere else in the admin area. */
export function cleanProfileText(value: unknown, max = 160): string {
  return String(value ?? "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

/** Accepts an optional international contact number, or null when empty. */
export function normalisePhone(value: unknown): { ok: true; phone: string | null } | { ok: false } {
  const raw = String(value ?? "").trim();
  if (!raw) return { ok: true, phone: null };
  if (!/^[+0-9()\-\s]{6,24}$/.test(raw)) return { ok: false };
  if (raw.replace(/\D/g, "").length < 6) return { ok: false };
  return { ok: true, phone: raw.replace(/\s+/g, " ") };
}
