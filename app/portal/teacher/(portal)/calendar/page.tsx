import type { Metadata } from "next";
import { requireTeacherPortal } from "@/lib/auth";
import { EmptyState, PageHeader, Panel } from "@/components/portal/Primitives";
import { Badge } from "@/components/ui/Badge";
import { formatDay, formatTime } from "@/lib/format";
import { teacherCalendar } from "@/lib/portal/teacher-data";

export const metadata: Metadata = {
  title: "Calendar · Teacher Portal",
  robots: { index: false, follow: false },
};

const DAY = 24 * 60 * 60 * 1000;

const dayKeyFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const kindLabels: Record<string, string> = {
  class: "Class",
  holiday: "Holiday",
  exam: "Examination",
  examination: "Examination",
  performance: "Performance",
  workshop: "Workshop",
  event: "Academy event",
  closure: "Closure",
  other: "Other",
};

const kindTones = {
  class: "leaf",
  holiday: "peach",
  exam: "orange",
  examination: "orange",
  performance: "sun",
  workshop: "sun",
  event: "peach",
  closure: "orange",
  other: "outline",
} as const;

export default async function TeacherCalendarPage() {
  const { teacher } = await requireTeacherPortal();
  const now = Date.now();
  const from = new Date(now).toISOString();
  const to = new Date(now + 60 * DAY).toISOString();

  const items = teacherCalendar(teacher.id, from, to);
  const week = items.filter(
    (item) => new Date(item.startsAt).getTime() < now + 7 * DAY,
  );

  const byDay = new Map<string, typeof items>();
  for (const item of items) {
    const key = dayKeyFormat.format(new Date(item.startsAt));
    byDay.set(key, [...(byDay.get(key) ?? []), item]);
  }

  return (
    <>
      <PageHeader
        eyebrow="Teaching"
        title="Calendar"
        description="Your classes and academy events for the next 60 days. All times are India Standard Time."
      />

      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <Panel
          title="This week"
          description={`${week.length} entr${week.length === 1 ? "y" : "ies"}`}
        >
          {week.length === 0 ? (
            <p className="px-5 py-6 text-[0.875rem] text-ink-muted">
              Nothing scheduled in the next seven days.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {week.map((item) => (
                <li key={`${item.source}-${item.id}`} className="px-5 py-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[0.875rem] font-semibold text-ink">
                        {item.allDay ? "All day" : formatTime(item.startsAt)} ·{" "}
                        {item.title}
                      </p>
                      <p className="text-[0.75rem] text-ink-muted">
                        {formatDay(item.startsAt)}
                        {item.location ? ` · ${item.location}` : ""}
                      </p>
                    </div>
                    <Badge tone={kindTones[item.kind as keyof typeof kindTones] ?? "outline"}>
                      {kindLabels[item.kind] ?? item.kind}
                    </Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Next 60 days" description="Grouped by day.">
          {items.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon="calendar"
                title="Nothing on the calendar"
                description="Your classes and academy events will appear here once they are scheduled."
              />
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {[...byDay.entries()].map(([key, dayItems]) => (
                <li key={key} className="px-5 py-4">
                  <p className="text-[0.8125rem] font-semibold text-ink">
                    {formatDay(`${key}T12:00:00+05:30`)}
                  </p>
                  <ul className="mt-2 space-y-2">
                    {dayItems.map((item) => (
                      <li
                        key={`${item.source}-${item.id}`}
                        className="flex flex-wrap items-center gap-2"
                      >
                        <span className="w-20 flex-none text-[0.75rem] font-semibold text-ink-muted">
                          {item.allDay ? "All day" : formatTime(item.startsAt)}
                        </span>
                        <span className="text-[0.875rem] text-ink">{item.title}</span>
                        <Badge
                          tone={kindTones[item.kind as keyof typeof kindTones] ?? "outline"}
                        >
                          {kindLabels[item.kind] ?? item.kind}
                        </Badge>
                        {item.status === "cancelled" && (
                          <Badge tone="orange">Cancelled</Badge>
                        )}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
