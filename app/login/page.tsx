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
    "Sign in to the SriKeys Academy Student & Parent Portal or Teacher Portal.",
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
      "An individual sign-in for each teacher — assigned students, teaching timetable, attendance, homework and progress updates.",
    badge: "Teachers",
  },
];

export default async function LoginChooserPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>;
}) {
  const user = await getSessionUser();
  if (user) {
    if (user.role === "student" || user.role === "parent") {
      redirect("/portal/student");
    }
    if (user.role === "teacher") redirect("/portal/teacher");
  }

  const { notice } = await searchParams;

  return (
    <AuthShell
      eyebrow="Portal access"
      title="Sign in to SriKeys Academy."
      intro="The public website is open to everyone. Student records, teaching schedules and financial details live in a separate, authenticated portal."
    >
      <div className="space-y-4">
        {notice === "admin" && (
          <div className="rounded-xl border border-line bg-white p-4 text-[0.875rem] text-ink-muted">
            Administrator access will open with the admin dashboard in a later
            task.
          </div>
        )}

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
          Accounts are created by the academy. Administrator access is separate
          and will be added with the admin dashboard.
        </p>
      </div>
    </AuthShell>
  );
}
