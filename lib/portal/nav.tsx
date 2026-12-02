import type { Role } from "@/lib/auth";

/**
 * Portal information architecture.
 *
 * One navigation model for all three portals. Student and parent share the
 * exact same list; only the labels and the finance items differ by role.
 * Every href here must resolve to a real page.
 */

export type PortalKey = "student" | "teacher" | "admin";

export const portalNames: Record<PortalKey, string> = {
  student: "Student & Parent Portal",
  teacher: "Teacher Portal",
  admin: "Admin Portal",
};

export const portalBase: Record<PortalKey, string> = {
  student: "/portal/student",
  teacher: "/portal/teacher",
  admin: "/portal/admin",
};

const iconPaths = {
  dashboard: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  music:
    "M9 18a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM9 15V5l10-2v10",
  users:
    "M9 12a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.5 20a6.5 6.5 0 0 1 13 0M16 5.5a3 3 0 0 1 0 6M18.5 13.5a5.5 5.5 0 0 1 3.5 6.5",
  timetable: "M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  calendar: "M4 8h16M8 3v4M16 3v4M4 6h16v14H4z",
  attendance: "M9 12.5l2 2 4-4.5M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  homework: "M9 4h6v3H9zM7 5.5H5v15h14v-15h-2M9 12h6M9 16h4",
  video: "M4 5h16v14H4zM10 9l5 3-5 3z",
  resources: "M4 5.5A2.5 2.5 0 0 1 6.5 3H11v18H6.5A2.5 2.5 0 0 1 4 18.5zM20 5.5A2.5 2.5 0 0 0 17.5 3H13v18h4.5A2.5 2.5 0 0 0 20 18.5z",
  reports: "M7 3h7l4 4v14H7zM14 3v4h4M10 12h6M10 16h4",
  announcements: "M4 10v4h3l8 4V6l-8 4zM18 9v6",
  fees: "M7 5h9M7 9h9M15 5c0 4-3 4-9 4l7 10",
  invoices: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6",
  profile: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21a8 8 0 0 1 16 0",
  classes: "M12 3l9 5-9 5-9-5zM3 13l9 5 9-5",
  courses: "M3 8l9-4 9 4-9 4zM7 10.5V16c0 1.5 2.2 3 5 3s5-1.5 5-3v-5.5",
  enquiries: "M4 4h16v8h-5l-1 3h-4l-1-3H4zM4 12v8h16v-8",
  website:
    "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM3 12h18M12 3c2.5 3 2.5 15 0 18M12 3c-2.5 3-2.5 15 0 18",
  bell: "M6 9a6 6 0 1 1 12 0c0 4 2 5 2 5H4s2-1 2-5M10 20a2 2 0 0 0 4 0",
  menu: "M4 7h16M4 12h16M4 17h16",
  close: "m6 6 12 12M18 6 6 18",
  chevron: "m6 9 6 6 6-6",
  logout: "M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 8l-4 4 4 4M6 12h10",
  shield: "M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z",
  inbox: "M4 13h4l2 3h4l2-3h4M4 13V6h16v7M4 13v5h16v-5",
} as const;

export type IconName = keyof typeof iconPaths;

export function NavIcon({
  name,
  className,
}: {
  name: IconName;
  className?: string;
}) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d={iconPaths[name]} />
    </svg>
  );
}

export type NavItem = {
  label: string;
  href: string;
  slug: string;
  icon: IconName;
  summary: string;
  roles?: Role[];
};

export type NavGroup = { label: string; items: NavItem[] };

function item(
  base: string,
  slug: string,
  label: string,
  icon: IconName,
  summary: string,
  roles?: Role[],
): NavItem {
  return {
    label,
    href: slug ? `${base}/${slug}` : base,
    slug,
    icon,
    summary,
    roles,
  };
}

/** Every role that may open the shared family portal. */
const familyNav = (base: string, role: Role): NavItem[] => {
  const isParent = role === "parent";
  const items: NavItem[] = [
    item(base, "", "Dashboard", "dashboard", "Your week at a glance."),
    item(
      base,
      "classes",
      isParent ? "My Children" : "My Classes",
      isParent ? "users" : "music",
      isParent
        ? "Each child, their timetable and class joining links."
        : "Your timetable, teacher and class joining links.",
    ),
    item(base, "calendar", "Calendar", "calendar", "Classes, holidays, exams and academy events."),
    item(base, "attendance", "Attendance", "attendance", "Every class, marked and summarised."),
    item(base, "homework", "Homework", "homework", "Assignments, submissions and teacher feedback."),
    item(base, "videos", "Video Library", "video", "Your teacher's lesson videos."),
    item(base, "resources", "Learning Resources", "resources", "Sheets, guides and study material."),
    item(base, "reports", "Progress Reports", "reports", "Published report cards, term by term."),
    item(base, "announcements", "Announcements", "announcements", "Notices from the academy."),
  ];

  if (isParent) {
    items.push(
      item(base, "fees", "Fees & Payments", "fees", "Monthly fees, dues and payment history."),
      item(base, "invoices", "Invoices & Receipts", "invoices", "Download invoices and receipts."),
    );
  }

  items.push(
    item(base, "profile", "Profile", "profile", "Your details and password."),
  );

  return items;
};

const teacherNav = (base: string): NavItem[] => [
  item(base, "", "Dashboard", "dashboard", "Today's teaching and what needs attention."),
  item(base, "students", "My Students", "users", "The students assigned to you."),
  item(base, "timetable", "My Timetable", "timetable", "Your daily and weekly teaching schedule."),
  item(base, "calendar", "Calendar", "calendar", "Classes, holidays and academy events."),
  item(base, "attendance", "Attendance", "attendance", "Mark and correct attendance."),
  item(base, "homework", "Homework", "homework", "Assign work to your students."),
  item(
    base,
    "homework-submissions",
    "Homework Submissions",
    "inbox",
    "Student work waiting for your feedback.",
  ),
  item(base, "videos", "Video Library", "video", "Lesson videos shared with your students."),
  item(base, "resources", "Learning Resources", "resources", "Worksheets and sheet music."),
  item(base, "reports", "Progress Reports", "reports", "Draft assessments and submit them for review."),
  item(base, "announcements", "Announcements", "announcements", "Academy notices for teachers."),
  item(base, "notifications", "Notifications", "bell", "Submissions, returned reports and today's classes."),
  item(base, "profile", "Profile", "profile", "Your details and contact preferences."),
  item(
    base,
    "account-security",
    "Account & Security",
    "shield",
    "Your sign-in and academy security rules.",
  ),
];

const adminNav = (base: string): NavItem[] => [
  item(base, "", "Dashboard", "dashboard", "Academy activity and what needs attention."),
  item(base, "students", "Students", "users", "Student records, accounts and parent links."),
  item(base, "teachers", "Teachers", "shield", "Teacher accounts and assignments."),
  item(base, "invitations", "Invitations", "enquiries", "Account and password-reset links, with status."),
  item(base, "classes", "Classes", "classes", "Schedules, teachers, students and class links."),
  item(base, "attendance", "Attendance", "attendance", "Monitor and correct attendance."),
  item(base, "homework", "Homework", "homework", "Assignments and submissions across the academy."),
  item(
    base,
    "reports",
    "Reports",
    "reports",
    "Review, return and publish report cards.",
  ),
  item(base, "courses", "Courses", "courses", "Programmes and course information."),
  item(base, "resources", "Resources", "resources", "The academy's material library."),
  item(base, "videos", "Video Library", "video", "All lesson videos and their access."),
  item(base, "fees", "Fees", "fees", "Fee plans, payments and balances."),
  item(base, "invoices", "Invoices & Receipts", "invoices", "Issue invoices and receipts."),
  item(base, "announcements", "Announcements", "announcements", "Notices and their recipients."),
  item(base, "enquiries", "Enquiries", "enquiries", "Website enquiries and follow-up."),
  item(base, "website", "Website", "website", "Selected public website content."),
  item(base, "audit", "Audit Log", "shield", "A read-only record of changes made in the portal."),
  item(base, "account-security", "Account & Security", "shield", "Your sign-in and academy security rules."),
  item(base, "profile", "Profile", "profile", "Your details and password."),
];

const groupTitles = {
  overview: "Overview",
  family: "Learning",
  academy: "Academy",
  finances: "Family",
  account: "Account",
} as const;

export function portalNav(portal: PortalKey, role: Role): NavGroup[] {
  if (portal === "student") {
    const base = portalBase.student;
    const items = familyNav(base, role);
    const groups: NavGroup[] = [
      { label: groupTitles.overview, items: items.slice(0, 1) },
      { label: groupTitles.family, items: items.slice(1, 8) },
      {
        label: groupTitles.academy,
        items: items.filter((entry) => entry.slug === "announcements"),
      },
    ];
    const finance = items.filter(
      (entry) => entry.slug === "fees" || entry.slug === "invoices",
    );
    if (finance.length > 0) {
      groups.push({ label: groupTitles.finances, items: finance });
    }
    groups.push({
      label: groupTitles.account,
      items: items.filter((entry) => entry.slug === "profile"),
    });
    return groups;
  }

  if (portal === "teacher") {
    const base = portalBase.teacher;
    const items = teacherNav(base);
    const pick = (...slugs: string[]) =>
      items.filter((entry) => slugs.includes(entry.slug));
    return [
      { label: groupTitles.overview, items: pick("") },
      {
        label: "Teaching",
        items: pick(
          "students",
          "timetable",
          "calendar",
          "attendance",
          "homework",
          "homework-submissions",
        ),
      },
      { label: "Library", items: pick("videos", "resources", "reports") },
      { label: groupTitles.academy, items: pick("announcements", "notifications") },
      { label: groupTitles.account, items: pick("profile", "account-security") },
    ];
  }

  const base = portalBase.admin;
  const items = adminNav(base);
  const pick = (...slugs: string[]) =>
    items.filter((entry) => slugs.includes(entry.slug));
  return [
    { label: groupTitles.overview, items: pick("") },
    { label: "People", items: pick("students", "teachers", "invitations") },
    { label: "Teaching", items: pick("classes", "attendance", "homework", "reports") },
    { label: "Library", items: pick("courses", "resources", "videos") },
    { label: "Finance", items: pick("fees", "invoices") },
    { label: "Communication", items: pick("announcements", "enquiries") },
    { label: "Website", items: pick("website") },
    {
      label: groupTitles.account,
      items: pick("audit", "account-security", "profile"),
    },
  ];
}

export function navItemFor(
  portal: PortalKey,
  role: Role,
  section: string,
): NavItem | undefined {
  return portalNav(portal, role)
    .flatMap((group) => group.items)
    .find((entry) => entry.slug === section);
}
