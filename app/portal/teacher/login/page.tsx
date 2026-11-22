import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/portal/AuthShell";
import { LoginForm } from "@/components/portal/LoginForm";
import { getSessionUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Teacher sign in · SriKeys Academy",
  robots: { index: false, follow: false },
};

export default async function TeacherLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const user = await getSessionUser();
  if (user) {
    if (user.role === "teacher") redirect("/portal/teacher");
    if (user.role === "student" || user.role === "parent") {
      redirect("/portal/student");
    }
  }

  const { error, next } = await searchParams;

  return (
    <AuthShell
      eyebrow="Teacher Portal"
      title="Teach, record, follow up."
      intro="An individual account for every teacher. You see the students assigned to you, mark their attendance and record progress — nothing outside your own teaching."
    >
      <LoginForm
        portal="teacher"
        error={error}
        next={next}
        demoAccounts={[
          {
            role: "teacher — assigned Aarav and Meera",
            email: "ananya@srikeysacademy.com",
          },
          {
            role: "teacher — assigned Meera only",
            email: "arjun@srikeysacademy.com",
          },
        ]}
      />
    </AuthShell>
  );
}
