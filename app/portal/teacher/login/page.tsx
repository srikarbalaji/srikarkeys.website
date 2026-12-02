import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/portal/AuthShell";
import { LoginForm } from "@/components/portal/LoginForm";
import { accountIsLinked, getSessionUser } from "@/lib/auth";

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
  let unlinkedEmail: string | undefined;

  if (user) {
    if (user.role === "admin") redirect("/portal/admin");
    if (user.role === "student" || user.role === "parent") {
      redirect("/portal/student");
    }
    if (user.role === "teacher") {
      // Same check the teacher guard uses, so an unlinked teacher stays here
      // instead of bouncing between the portal and this page.
      if (accountIsLinked(user)) redirect("/portal/teacher");
      unlinkedEmail = user.email;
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
        error={unlinkedEmail ? "unlinked" : error}
        next={next}
        signedInEmail={unlinkedEmail}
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
