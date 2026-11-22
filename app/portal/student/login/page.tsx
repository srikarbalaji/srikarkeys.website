import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/portal/AuthShell";
import { LoginForm } from "@/components/portal/LoginForm";
import { getSessionUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Student & Parent sign in · SriKeys Academy",
  robots: { index: false, follow: false },
};

export default async function StudentLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const user = await getSessionUser();
  if (user) {
    if (user.role === "student" || user.role === "parent") {
      redirect("/portal/student");
    }
    if (user.role === "teacher") redirect("/portal/teacher");
  }

  const { error, next } = await searchParams;

  return (
    <AuthShell
      eyebrow="Student & Parent Portal"
      title="Your music, your progress."
      intro="One sign-in for the student and their parent or guardian. Both see the same timetable, attendance, homework and progress — neither can alter official records."
    >
      <LoginForm
        portal="student"
        error={error}
        next={next}
        demoAccounts={[
          { role: "student", email: "aarav@srikeysacademy.com" },
          { role: "student", email: "meera@srikeysacademy.com" },
          {
            role: "parent of both students",
            email: "parent@srikeysacademy.com",
          },
        ]}
      />
    </AuthShell>
  );
}
