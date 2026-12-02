import type { Metadata } from "next";
import Link from "next/link";
import { requireStudentPortal } from "@/lib/auth";
import { all } from "@/lib/db";
import { EmptyState, PageHeader, Panel, StatTile } from "@/components/portal/Primitives";
import { Badge } from "@/components/ui/Badge";
import { formatDateTime } from "@/lib/format";
import { announcementsFor } from "@/lib/portal/overview";

export const metadata: Metadata = {
  title: "Announcements · Student & Parent Portal",
  robots: { index: false, follow: false },
};

const audienceLabel: Record<string, string> = {
  all: "Everyone",
  students: "Students",
  parents: "Parents",
  teachers: "Teachers",
};

export default async function AnnouncementsPage() {
  const { user } = await requireStudentPortal();
  const announcements = announcementsFor(user.role, 30, user.id);

  const readIds = new Set(
    all<{ announcementId: string }>(
      "SELECT announcement_id AS announcementId FROM announcement_reads WHERE user_id = ?",
      user.id,
    ).map((row) => row.announcementId),
  );

  const unread = announcements.filter((item) => !readIds.has(item.id)).length;

  return (
    <>
      <PageHeader
        eyebrow="Student & Parent Portal"
        title="Announcements"
        description="Notices from the academy: schedule changes, events, exams and reminders."
      />

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <StatTile label="Published notices" value={announcements.length} icon="bell" tone="peach" />
        <StatTile
          label="Unread"
          value={unread}
          tone={unread > 0 ? "cream" : "white"}
          hint={unread === 0 ? "You are up to date" : "Mark a notice as read to clear it"}
        />
        <StatTile
          label="Pinned"
          value={announcements.filter((item) => item.pinned === 1).length}
          tone="white"
        />
      </div>

      <div className="mt-6">
        <Panel title="Notices" description="Newest first, pinned notices at the top.">
          {announcements.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon="bell"
                title="No announcements"
                description="Academy notices appear here. You can mark each one as read."
              />
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {announcements.map((announcement) => {
                const isRead = readIds.has(announcement.id);
                return (
                  <li key={announcement.id} className="px-5 py-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          {announcement.pinned === 1 && <Badge tone="sun">Pinned</Badge>}
                          <Badge tone={isRead ? "outline" : "leaf"}>
                            {isRead ? "Read" : "Unread"}
                          </Badge>
                          <Badge tone="peach">
                            {audienceLabel[announcement.audience] ?? announcement.audience}
                          </Badge>
                        </div>
                        <h2 className="mt-2 font-display text-[1.0625rem] font-semibold text-ink">
                          {announcement.title}
                        </h2>
                      </div>
                      <p className="text-[0.75rem] text-ink-muted">
                        {formatDateTime(announcement.publishedAt)}
                      </p>
                    </div>

                    <p className="mt-2 max-w-[80ch] whitespace-pre-line text-[0.875rem] leading-relaxed text-ink-muted">
                      {announcement.body}
                    </p>

                    {!isRead && (
                      <form
                        action="/api/portal/announcements/read"
                        method="post"
                        className="mt-3"
                      >
                        <input
                          type="hidden"
                          name="announcement_id"
                          value={announcement.id}
                        />
                        <input
                          type="hidden"
                          name="return_to"
                          value="/portal/student/announcements"
                        />
                        <button
                          type="submit"
                          className="rounded-pill border border-line bg-white px-3.5 py-1.5 text-[0.8125rem] font-semibold text-ink hover:border-brand"
                        >
                          Mark as read
                        </button>
                      </form>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>

      <p className="mt-4 text-[0.8125rem] text-ink-muted">
        Looking for class details?{" "}
        <Link href="/portal/student/calendar" className="font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4">
          Open the calendar
        </Link>
        .
      </p>
    </>
  );
}
