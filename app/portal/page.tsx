import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";

export const metadata = {
  robots: { index: false, follow: false },
};

/** Entry point that sends a signed-in user to the correct portal. */
export default async function PortalEntryPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role === "student" || user.role === "parent") {
    redirect("/portal/student");
  }
  if (user.role === "teacher") redirect("/portal/teacher");
  if (user.role === "admin") redirect("/portal/admin");
  redirect("/login");
}
