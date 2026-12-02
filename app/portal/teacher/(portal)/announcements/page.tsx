import type { Metadata } from "next";
import { requireTeacherPortal } from "@/lib/auth";
import { all } from "@/lib/db";
import { EmptyState, PageHeader, Panel } from "@/components/portal/Primitives";
import { Badge } from "@/components/ui/Badge";
import { formatDateTime } from "@/lib/format";
import { announcementsFor } from "@/lib/portal/overview";

export const metadata: Metadata = {
  title: "Announcements · Teacher Portal",
  robots: { index: false, follow: false },
};

export default async function TeacherAnnouncementsPage() {
  const { user } = await requireTeacherPortal();
  const announcements = announcementsFor("teacher", 30, user.id);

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
        eyebrow="Academy"
        title="Announcements"
        description="Notices from the academy office: schedules, events, examinations and reminders for teachers."
        actions={<Badge tone={unread > 0 ? "orange" : "leaf"}>{unread} unread</Badge>}
      />

      <div className="mt-6">
        <Panel title={`${announcements.length} notice${announcements.length === 1 ? "" : "s"}`}>
          {announcements.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon="announcements"
                title="No announcements"
                description="Academy notices for teachers will appear here."
              />
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {announcements.map((announcement) => {
                const read = readIds.has(announcement.id);
                return (
                  <li key={announcement.id} className="px-5 py-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-[0.9375rem] font-semibold text-ink">
                            {announcement.title}
                          </h2>
                          {!read && <Badge tone="orange">New</Badge>}
                          {announcement.pinned === 1 && (
                            <Badge tone="sun">Pinned</Badge>
                          )}
                        </div>
                        <p className="mt-2 whitespace-pre-line text-[0.875rem] leading-relaxed text-ink-muted">
                          {announcement.body}
                        </p>
                        <p className="mt-2 text-[0.75rem] text-ink-muted">
                          {formatDateTime(announcement.publishedAt)}
                        </p>
                      </div>
                      {!read && (
                        <form
                          action="/api/portal/announcements/read"
                          method="post"
                        >
                          <input
                            type="hidden"
                            name="announcement_id"
                            value={announcement.id}
                          />
                          <input
                            type="hidden"
                            name="return_to"
                            value="/portal/teacher/announcements"
                          />
                          <button
                            type="submit"
                            className="rounded-pill border border-line bg-white px-3 py-1.5 text-[0.75rem] font-semibold text-ink hover:border-brand"
                          >
                            Mark read
                          </button>
                        </form>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
