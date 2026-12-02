import Link from "next/link";
import { Panel } from "@/components/portal/Primitives";
import { formatShortDate } from "@/lib/format";
import {
  listNotifications,
  unreadNotificationCount,
} from "@/lib/portal/notifications";

/**
 * Portal notifications built from real academy records (homework, videos,
 * reports, schedule changes and — parents only — fee reminders). "Mark all
 * read" is a real mutation scoped to the signed-in user.
 */
export function NotificationsPanel({ userId }: { userId: string }) {
  const items = listNotifications(userId, 6);
  const unread = unreadNotificationCount(userId);

  return (
    <Panel
      title="Notifications"
      description={
        unread > 0
          ? `${unread} unread`
          : "Everything here has been read."
      }
      action={
        unread > 0 ? (
          <form action="/api/portal/notifications/read" method="post">
            <input type="hidden" name="return_to" value="/portal/student" />
            <button
              type="submit"
              className="rounded-pill border border-line px-3 py-1.5 text-[0.75rem] font-semibold text-ink hover:border-brand"
            >
              Mark all read
            </button>
          </form>
        ) : undefined
      }
    >
      {items.length === 0 ? (
        <p className="px-5 py-6 text-[0.875rem] leading-relaxed text-ink-muted">
          No notifications yet. New homework, videos, reports and schedule changes
          appear here.
        </p>
      ) : (
        <ul className="divide-y divide-line">
          {items.map((item) => (
            <li key={item.id} className="px-5 py-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-[0.875rem] font-semibold text-ink">
                    {!item.readAt && (
                      <span
                        aria-label="Unread"
                        className="h-1.5 w-1.5 flex-none rounded-full bg-brand"
                      />
                    )}
                    {item.href ? (
                      <Link
                        href={item.href}
                        className="underline decoration-transparent underline-offset-4 transition-colors hover:decoration-brand"
                      >
                        {item.title}
                      </Link>
                    ) : (
                      item.title
                    )}
                  </p>
                  {item.body && (
                    <p className="mt-0.5 text-[0.8125rem] text-ink-muted">{item.body}</p>
                  )}
                </div>
                <p className="flex-none text-[0.6875rem] text-ink-muted">
                  {formatShortDate(item.createdAt)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
