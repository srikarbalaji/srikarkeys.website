import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/portal/AuthShell";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { buttonClass } from "@/components/ui/Button";
import { getSessionUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Login · SriKeys Academy",
  description:
    "Sign in to the SriKeys Academy Student & Parent Portal, Teacher Portal or Admin Portal.",
  robots: { index: false, follow: false },
};

const portals = [
  {
    href: "/portal/student/login",
    title: "Student & Parent Portal",
    description:
      "One shared sign-in for the student and their parent or guardian — timetable, attendance, homework, progress, fees and resources.",
    badge: "Students & parents",
  },
  {
    href: "/portal/teacher/login",
    title: "Teacher Portal",
    description:
      "An individual sign-in for each teacher — assigned students, teaching timetable, attendance, homework and progress reports.",
    badge: "Teachers",
  },
  {
    href: "/portal/admin/login",
    title: "Admin Portal",
    description:
      "The academy management system — accounts, classes, attendance, fees, report cards, announcements and enquiries.",
    badge: "Administrators",
  },
];

export default async function LoginChooserPage() {
  const user = await getSessionUser();
  if (user) {
    if (user.role === "admin") redirect("/portal/admin");
    if (user.role === "teacher") redirect("/portal/teacher");
    redirect("/portal/student");
  }

  return (
    <AuthShell
      eyebrow="Portal access"
      title="Sign in to SriKeys Academy."
      intro="The public website is open to everyone. Student records, teaching schedules and financial details live in a separate, authenticated portal."
    >
      <div className="space-y-4">
        {portals.map((portal) => (
          <Card key={portal.href} className="p-6">
            <Badge tone="outline">{portal.badge}</Badge>
            <h2 className="type-h3 mt-3">{portal.title}</h2>
            <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-muted">
              {portal.description}
            </p>
            <Link
              href={portal.href}
              className={buttonClass("primary", "md", "mt-5 w-full")}
            >
              Continue to sign in
            </Link>
          </Card>
        ))}

        <p className="text-[0.8125rem] leading-relaxed text-ink-muted">
          Accounts are created by the academy. Students, parents and teachers
          cannot register themselves — the administrator issues every sign-in.
        </p>
      </div>
    </AuthShell>
  );
}
