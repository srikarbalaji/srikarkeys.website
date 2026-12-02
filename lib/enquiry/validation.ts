/**
 * Enquiry validation, shared by the browser form and the API route.
 *
 * This module must stay free of Node-only imports so the client bundle can use
 * exactly the same rules as the server. Client-side validation is a courtesy;
 * the API always re-validates and never trusts what the browser sent.
 */

export const ENQUIRY_COURSES = ["Piano", "Keyboard", "Music Theory"] as const;

export type EnquiryCourse = (typeof ENQUIRY_COURSES)[number];

/**
 * Narrows an untrusted value (a query string, say) to a real programme name.
 * Returns undefined rather than guessing, so a bad link simply preselects
 * nothing instead of failing validation later.
 */
export function asEnquiryCourse(value: unknown): EnquiryCourse | undefined {
  const candidate = typeof value === "string" ? value.trim() : "";
  return (ENQUIRY_COURSES as readonly string[]).includes(candidate)
    ? (candidate as EnquiryCourse)
    : undefined;
}

export const ENQUIRY_LIMITS = {
  guardianName: 80,
  studentName: 80,
  email: 254,
  experience: 200,
  message: 2000,
} as const;

export const MIN_STUDENT_AGE = 3;
export const MAX_STUDENT_AGE = 99;

/** Raw form state: every value is a string because it comes from inputs. */
export type EnquiryDraft = {
  guardianName: string;
  studentName: string;
  email: string;
  phone: string;
  studentAge: string;
  course: string;
  experience: string;
  message: string;
};

/** Validated, normalised values ready for storage. */
export type EnquiryData = {
  guardianName: string;
  studentName: string;
  email: string;
  phone: string;
  studentAge: number;
  course: EnquiryCourse;
  experience: string;
  message: string;
};

export type EnquiryField = keyof EnquiryDraft;
export type EnquiryErrors = Partial<Record<EnquiryField | "form", string>>;

export const emptyEnquiry: EnquiryDraft = {
  guardianName: "",
  studentName: "",
  email: "",
  phone: "",
  studentAge: "",
  // Nothing is pre-selected by default: the family must choose one of the three.
  // A course link from a course card may preselect one (see asEnquiryCourse).
  course: "",
  experience: "",
  message: "",
};

/** Trims, drops control characters and collapses runs of whitespace. */
export function clean(value: unknown): string {
  return String(value ?? "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Like `clean` but keeps paragraph breaks, for the free-text message. */
export function cleanMultiline(value: unknown): string {
  return String(value ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function isEmail(value: string): boolean {
  if (value.length > ENQUIRY_LIMITS.email) return false;
  if (value.includes("..")) return false;
  return /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(value);
}

export type PhoneResult =
  | { ok: true; value: string }
  | { ok: false; error: string };

/**
 * Normalises an Indian mobile number to +91XXXXXXXXXX and accepts international
 * numbers written with a leading +. Anything else is rejected rather than
 * silently reformatted into a wrong number.
 */
export function normalisePhone(raw: string): PhoneResult {
  const trimmed = String(raw ?? "").trim();
  if (!trimmed) {
    return { ok: false, error: "Enter a phone number so the academy can reply." };
  }
  if (!/^\+?[\d\s().-]+$/.test(trimmed)) {
    return {
      ok: false,
      error: "Use digits only, with an optional leading + for the country code.",
    };
  }

  const digits = trimmed.replace(/\D/g, "");
  const international = trimmed.startsWith("+");

  if (international) {
    if (digits.length < 8 || digits.length > 15) {
      return {
        ok: false,
        error: "Enter a full international number, including the country code.",
      };
    }
    return { ok: true, value: `+${digits}` };
  }

  const isIndianMobile = (value: string) => /^[6-9]\d{9}$/.test(value);

  if (isIndianMobile(digits)) return { ok: true, value: `+91${digits}` };

  // 0XXXXXXXXXX — the domestic trunk prefix.
  if (digits.length === 11 && digits.startsWith("0") && isIndianMobile(digits.slice(1))) {
    return { ok: true, value: `+91${digits.slice(1)}` };
  }

  // 91XXXXXXXXXX — country code without the plus.
  if (digits.length === 12 && digits.startsWith("91") && isIndianMobile(digits.slice(2))) {
    return { ok: true, value: `+${digits}` };
  }

  return {
    ok: false,
    error:
      "Enter a 10-digit Indian mobile number, or include the country code (e.g. +44 7700 900123).",
  };
}

export type ValidationResult =
  | { ok: true; data: EnquiryData }
  | { ok: false; errors: EnquiryErrors };

/**
 * Validates a draft and returns normalised data. An empty string is not a
 * valid value for any required field, and oversized input is rejected rather
 * than truncated so nothing is silently lost.
 */
export function validateEnquiry(draft: EnquiryDraft): ValidationResult {
  const errors: EnquiryErrors = {};

  const guardianName = clean(draft.guardianName);
  const studentName = clean(draft.studentName);
  const email = clean(draft.email).toLowerCase();
  const course = clean(draft.course);
  const experience = clean(draft.experience);
  const message = cleanMultiline(draft.message);

  if (guardianName.length < 2) {
    errors.guardianName = "Enter the parent or guardian's name.";
  } else if (guardianName.length > ENQUIRY_LIMITS.guardianName) {
    errors.guardianName = `Keep this to ${ENQUIRY_LIMITS.guardianName} characters or fewer.`;
  }

  if (studentName.length < 2) {
    errors.studentName = "Enter the student's name.";
  } else if (studentName.length > ENQUIRY_LIMITS.studentName) {
    errors.studentName = `Keep this to ${ENQUIRY_LIMITS.studentName} characters or fewer.`;
  }

  if (!email) {
    errors.email = "Enter an email address.";
  } else if (!isEmail(email)) {
    errors.email = "Enter a valid email address, for example name@example.com.";
  }

  const phone = normalisePhone(draft.phone);
  if (!phone.ok) errors.phone = phone.error;

  const ageText = clean(draft.studentAge);
  const studentAge = Number(ageText);
  if (!ageText) {
    errors.studentAge = "Enter the student's age.";
  } else if (
    !/^\d{1,2}$/.test(ageText) ||
    !Number.isInteger(studentAge) ||
    studentAge < MIN_STUDENT_AGE ||
    studentAge > MAX_STUDENT_AGE
  ) {
    errors.studentAge = `Enter an age between ${MIN_STUDENT_AGE} and ${MAX_STUDENT_AGE}.`;
  }

  if (!course) {
    errors.course = "Choose a programme.";
  } else if (!(ENQUIRY_COURSES as readonly string[]).includes(course)) {
    errors.course = "Choose Piano, Keyboard or Music Theory.";
  }

  if (experience.length > ENQUIRY_LIMITS.experience) {
    errors.experience = `Keep this to ${ENQUIRY_LIMITS.experience} characters or fewer.`;
  }

  if (message.length > ENQUIRY_LIMITS.message) {
    errors.message = `Keep this to ${ENQUIRY_LIMITS.message} characters or fewer.`;
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    data: {
      guardianName,
      studentName,
      email,
      phone: phone.ok ? phone.value : "",
      studentAge,
      course: course as EnquiryCourse,
      experience,
      message,
    },
  };
}
