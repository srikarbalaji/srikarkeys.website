/** Shared wording for the password-change result codes. */
export const passwordErrorMessages: Record<string, string> = {
  current: "Your current password was not correct.",
  unchanged: "Choose a password that is different from your current one.",
  short: "Use at least the minimum number of characters.",
  long: "That password is too long.",
  mismatch: "The two passwords do not match.",
  empty: "Enter a new password.",
  email: "Do not use your email address as your password.",
  name: "Do not use your name as your password.",
};
