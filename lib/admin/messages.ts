/** Messages for the result codes the admin routes redirect with. */
export const adminErrorMessages: Record<string, string> = {
  invalid_name: "Enter a full name of at least two characters.",
  invalid_email: "Enter a valid email address.",
  invalid_date: "Enter the date of birth in YYYY-MM-DD format.",
  invalid_parent_email: "Enter a valid parent email address.",
  parent_same_email:
    "The parent email must be different from the student's login email.",
  parent_role:
    "That email belongs to an existing non-parent account. Use a different address.",
  email_taken: "An account with that email already exists.",
  not_found: "That record no longer exists.",
  course_missing: "That course no longer exists.",
  teacher_missing: "A selected teacher no longer exists.",
  invalid_student: "A selected student no longer exists.",
  not_reissuable:
    "That invitation can no longer be reissued. Activate the account or issue access again.",
  already_linked: "That parent is already linked to this student.",
  note: "Enter a note between 5 and 2000 characters. The teacher needs something to act on.",
  status:
    "That report is not in the right state for this action. Reload the page to see its current status.",
  confirm: "Tick the confirmation box before publishing.",
  report: "That report no longer exists.",
  invalid_action: "That action is not recognised.",
  server: "Something went wrong while saving. Please try again.",
  invalid_title: "Enter a title of at least three characters.",
  invalid_body: "Enter the notice text (at least five characters).",
  invalid_material: "Choose a valid material type for this item.",
  invalid_category: "Choose a category from the list.",
  invalid_audience: "Choose a valid audience.",
  invalid_url: "Enter a full https:// address.",
  unsupported_video:
    "Use a YouTube or Vimeo link, or a direct https:// MP4 or WebM file.",
  missing_student: "Choose the student this item is for.",
  missing_course: "Choose the course group this item is for.",
  missing_content: "Add a file or a link before publishing.",
  archived: "That item is archived. Only a live item can be published.",
  invalid_file:
    "That file was rejected. Upload a PDF, PNG or JPEG within its size limit.",
  invalid_thumbnail:
    "The thumbnail was rejected. Upload a PNG or JPEG image up to 5 MB.",
  file_too_large: "That file is larger than the 10 MB limit for documents.",
  file_empty: "The uploaded file is empty.",
  invalid_kind: "That library type is not recognised.",
  invalid_expiry: "Enter the expiry date as YYYY-MM-DD.",
  invalid_level: "Enter a course level of at least two characters.",
  invalid_duration: "Lesson length must be between 15 and 240 minutes.",
  invalid_fee: "Enter the monthly fee in rupees (for example 4500 or 4500.50).",
  invalid_order: "Sort order must be a whole number between 0 and 9999.",
  invalid_status: "Choose whether the course is active or inactive.",
  duplicate_course: "A course with that title already exists.",
  invalid_time: "Enter a valid date and start time.",
  invalid_session_type: "Choose a valid class type.",
  student_not_enrolled:
    "That student has no active enrolment in the chosen course. Enrol them from their student record first.",
  teacher_not_assigned:
    "That teacher is not assigned to this student. Assign the teacher on the student record, or choose the student's enrolled teacher.",
  conflict_teacher:
    "That teacher already has a class overlapping this time. Choose another time or teacher.",
  conflict_student:
    "That student already has a class overlapping this time. Choose another time.",
  history_locked:
    "This class has already started or has attendance recorded, so its course, teacher, student and time cannot be changed.",
  cannot_edit_cancelled:
    "A cancelled class cannot be edited. Restore it first if it is going ahead.",
  cancel_reason: "Give a cancellation reason of at least five characters.",
  attendance_exists: "Attendance is recorded, so this class can no longer be cancelled or restored.",
  cannot_cancel: "Only a scheduled class can be cancelled.",
  cannot_restore: "Only a cancelled class can be restored.",
  invalid_meeting_url:
    "Use a Google Meet, Zoom, Microsoft Teams, Whereby or Jitsi link starting with https://",
  invalid_phone: "Enter a contact number using digits, spaces, brackets, + or -.",
  attendance_status: "Choose present, late, absent or excused.",
  attendance_note: "Keep the attendance note under 500 characters.",
  attendance_future: "This class has not started yet, so attendance cannot be marked.",
  attendance_cancelled: "This class was cancelled, so it cannot be marked.",
};

export function adminErrorMessage(code: string | undefined): string | undefined {
  if (!code) return undefined;
  return adminErrorMessages[code] ?? "That action could not be completed.";
}

export const invitationStatusLabels: Record<string, string> = {
  pending: "Pending",
  accepted: "Accepted",
  expired: "Expired",
  revoked: "Revoked",
  superseded: "Replaced",
};

export const invitationDeliveryLabels: Record<string, string> = {
  pending: "Not sent",
  sent: "Email sent",
  failed: "Email failed",
  not_configured: "Email not configured",
};
