/** Messages for the result codes the teacher routes redirect with. */
export const teacherErrorMessages: Record<string, string> = {
  forbidden: "This action is only available to teacher accounts.",
  session: "That class is not on your timetable, so it cannot be marked.",
  future: "A class cannot be marked before it starts.",
  cancelled: "A cancelled class cannot be marked.",
  status: "Choose one of present, late, absent or excused.",
  note: "That note is too long. Keep it under 500 characters.",
  exists: "Attendance for this class is already recorded. Use Correct attendance.",
  title: "Enter a homework title of at least three characters.",
  instructions: "Add instructions for the student.",
  long: "One of the fields is longer than allowed.",
  due: "Enter a due date on or after the issue date.",
  course: "Choose a course you teach.",
  students: "Select at least one of your assigned students.",
  student: "One of the selected students is not assigned to you.",
  file: "A file could not be uploaded. Use a PDF, image, audio or video file within the size limit.",
  homework: "That homework is no longer available on your account.",
  submission: "That submission is not waiting for review.",
  comment: "Add a short comment before saving your review.",
  observation: "Enter the observation text.",
  category: "Choose a valid category.",
  visibility: "Choose whether the observation is shared or internal.",
  observed: "Enter the date of the observation.",
  report: "That report is not on your account.",
  period: "Enter a period label of at least three characters.",
  kind: "Choose monthly or quarterly.",
  summary: "Add a summary before submitting the report for review.",
  grades: "Choose a grade for all seven categories before submitting.",
  grade: "Use one of the six SriKeys grades.",
  locked: "This report has been submitted and is locked while the academy reviews it.",
  changed:
    "This report changed while you were editing it. Reload the page and try again.",
  published: "Published reports cannot be edited. The academy manages publication.",
  duplicate: "A report for that student and period already exists.",
  invalid_action: "Teachers can save a draft or submit for academy review. Publishing is done by the academy.",
  not_found: "That record no longer exists.",
  server: "Something went wrong while saving. Please try again.",
};

export function teacherErrorMessage(code: string | undefined): string | undefined {
  if (!code) return undefined;
  return teacherErrorMessages[code] ?? "That action could not be completed.";
}

export const observationCategories = [
  { key: "lesson", label: "Lesson note" },
  { key: "practice", label: "Practice & preparation" },
  { key: "theory", label: "Theory" },
  { key: "sight_reading", label: "Sight reading" },
  { key: "aural", label: "Aural" },
  { key: "technique", label: "Technique" },
  { key: "repertoire", label: "Repertoire" },
  { key: "behaviour", label: "Engagement & behaviour" },
  { key: "other", label: "Other" },
] as const;

export const observationCategoryLabels: Record<string, string> = Object.fromEntries(
  observationCategories.map((entry) => [entry.key, entry.label]),
);

export const homeworkCategories = [
  { key: "", label: "General" },
  { key: "piano_practice", label: "Piano practice" },
  { key: "keyboard_practice", label: "Keyboard practice" },
  { key: "music_theory", label: "Music theory" },
  { key: "theory_worksheet", label: "Theory worksheet" },
  { key: "sheet_music", label: "Sheet music" },
  { key: "listening", label: "Listening" },
  { key: "other", label: "Other" },
] as const;
