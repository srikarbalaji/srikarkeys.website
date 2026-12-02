/**
 * Password rules for account setup, resets and self-service changes.
 *
 * Client and server both call this so the guidance can never drift. The server
 * always re-validates; the browser form is a courtesy.
 */

export const MIN_PASSWORD_LENGTH = 12;
export const MAX_PASSWORD_LENGTH = 200;

export type PasswordErrorCode =
  | "empty"
  | "short"
  | "long"
  | "mismatch"
  | "email"
  | "name";

export type PasswordCheck =
  | { ok: true }
  | { ok: false; error: string; code: PasswordErrorCode };

export function validateNewPassword(
  password: unknown,
  confirmation: unknown,
  context: { email?: string | null; fullName?: string | null } = {},
): PasswordCheck {
  const value = typeof password === "string" ? password : "";
  const again = typeof confirmation === "string" ? confirmation : "";

  if (value.trim().length === 0) {
    return { ok: false, error: "Enter a password.", code: "empty" };
  }
  if (value.length < MIN_PASSWORD_LENGTH) {
    return {
      ok: false,
      error: `Use at least ${MIN_PASSWORD_LENGTH} characters. A short phrase you remember is ideal.`,
      code: "short",
    };
  }
  if (value.length > MAX_PASSWORD_LENGTH) {
    return {
      ok: false,
      error: `Keep the password under ${MAX_PASSWORD_LENGTH} characters.`,
      code: "long",
    };
  }
  if (value !== again) {
    return { ok: false, error: "The two passwords do not match.", code: "mismatch" };
  }

  const email = (context.email ?? "").trim().toLowerCase();
  if (email && value.trim().toLowerCase() === email) {
    return {
      ok: false,
      error: "Do not use your email address as your password.",
      code: "email",
    };
  }

  const name = (context.fullName ?? "").trim().toLowerCase();
  if (name.length >= 4 && value.trim().toLowerCase() === name) {
    return {
      ok: false,
      error: "Do not use your name as your password.",
      code: "name",
    };
  }

  return { ok: true };
}
