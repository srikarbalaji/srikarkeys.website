import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/portal/AuthShell";
import { LoginForm } from "@/components/portal/LoginForm";
import { getSessionUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Administrator sign in · SriKeys Academy",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const user = await getSessionUser();
  if (user) {
    if (user.role === "admin") redirect("/portal/admin");
    if (user.role === "teacher") redirect("/portal/teacher");
    if (user.role === "student" || user.role === "parent") {
      redirect("/portal/student");
    }
    // Any other role stays here rather than being sent to a portal it may
    // not be allowed to open. Only an admin can enter the admin portal.
  }

  const { error, next } = await searchParams;

  return (
    <AuthShell
      eyebrow="Admin Portal"
      title="Run the academy."
      intro="The academy management system: student and teacher accounts, classes, attendance, fees, report cards and announcements. Administrator access is issued by SriKeys Academy."
    >
      <LoginForm
        portal="admin"
        error={error}
        next={next}
        demoAccounts={[
          { role: "administrator", email: "admin@srikeysacademy.com" },
        ]}
      />
    </AuthShell>
  );
}
