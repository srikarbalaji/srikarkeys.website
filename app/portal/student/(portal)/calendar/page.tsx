import type { Metadata } from "next";
import Link from "next/link";
import { requireStudentPortal } from "@/lib/auth";
import { EmptyState, PageHeader, Panel } from "@/components/portal/Primitives";
import { Badge } from "@/components/ui/Badge";
import { formatDay, formatTime } from "@/lib/format";
import { classesForStudent, calendarEventsFrom, type CalendarItem } from "@/lib/portal/student-data";

export const metadata: Metadata = {
  title: "Calendar · Student & Parent Portal",
  robots: { index: false, follow: false },
};

const dayKeyFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const monthLabelFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata",
  month: "long",
  year: "numeric",
});

const weekdayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const pad = (value: number) => String(value).padStart(2, "0");

const kindLabel: Record<string, string> = {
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

const kindTone: Record<string, "leaf" | "sun" | "peach" | "orange" | "outline"> = {
  class: "leaf",
  holiday: "peach",
  exam: "orange",
  examination: "orange",
  performance: "sun",
  workshop: "sun",
  event: "peach",
  closure: "orange",
  other: "outline",
};

function visibleRangeFromMonth(year: number, month: number) {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const leading = (first.getUTCDay() + 6) % 7;
  const start = new Date(Date.UTC(year, month - 1, 1 - leading));
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const trailing = (7 - ((leading + daysInMonth) % 7)) % 7;
  const end = new Date(Date.UTC(year, month - 1, daysInMonth + trailing));
  return { start, end, leading, daysInMonth };
}

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; month?: string; date?: string }>;
}) {
  const { user, student } = await requireStudentPortal();
  const { view, month, date } = await searchParams;
  const mode = view === "week" || view === "upcoming" ? view : "month";

  const todayKey = dayKeyFormat.format(new Date());
  const [todayYear, todayMonth] = todayKey.split("-").map(Number);
  const monthMatch = /^(\d{4})-(\d{2})$/.exec(month ?? "");
  const year = monthMatch ? Number(monthMatch[1]) : todayYear;
  const monthNumber = monthMatch ? Number(monthMatch[2]) : todayMonth;

  const audiences = user.role === "parent" ? ["all", "parents"] : ["all", "students"];

  // Work out the visible window first, then load everything for it in one go.
  let rangeStart: Date;
  let rangeEnd: Date;
  let cells: { key: string; day: number; inMonth: boolean }[] = [];
  let weekDays: string[] = [];

  if (mode === "month") {
    const { start, end, leading, daysInMonth } = visibleRangeFromMonth(year, monthNumber);
    rangeStart = start;
    rangeEnd = new Date(end.getTime() + 86_400_000);
    cells = Array.from({ length: leading + daysInMonth + ((7 - ((leading + daysInMonth) % 7)) % 7) }, (_, index) => {
      const offset = index - leading;
      const value = new Date(Date.UTC(year, monthNumber - 1, 1 + offset));
      return {
        key: `${value.getUTCFullYear()}-${pad(value.getUTCMonth() + 1)}-${pad(value.getUTCDate())}`,
        day: value.getUTCDate(),
        inMonth: value.getUTCMonth() === monthNumber - 1,
      };
    });
  } else if (mode === "week") {
    const anchorKey = /^\d{4}-\d{2}-\d{2}$/.test(date ?? "") ? (date as string) : todayKey;
    const anchor = new Date(`${anchorKey}T12:00:00+05:30`);
    const monday = new Date(anchor.getTime() - ((anchor.getUTCDay() + 6) % 7) * 86_400_000);
    // Re-anchor to IST midnight through the ISO date, avoiding UTC drift.
    const mondayKey = dayKeyFormat.format(monday);
    const mondayStart = new Date(`${mondayKey}T00:00:00+05:30`);
    rangeStart = mondayStart;
    rangeEnd = new Date(mondayStart.getTime() + 7 * 86_400_000);
    weekDays = Array.from({ length: 7 }, (_, index) =>
      dayKeyFormat.format(new Date(mondayStart.getTime() + index * 86_400_000)),
    );
  } else {
    const start = new Date(`${todayKey}T00:00:00+05:30`);
    rangeStart = start;
    rangeEnd = new Date(start.getTime() + 60 * 86_400_000);
  }

  const from = rangeStart.toISOString();
  const to = rangeEnd.toISOString();

  const classes: CalendarItem[] = classesForStudent(student.id, { from, to, limit: 120 }).map(
    (session) => ({
      id: session.id,
      source: "class",
      title: `${session.courseTitle} · ${session.teacherName}`,
      startsAt: session.startsAt,
      endsAt: session.endsAt,
      allDay: false,
      kind: "class",
      location: session.location,
      status: session.status,
    }),
  );

  const items = [...classes, ...calendarEventsFrom(from, to, audiences)].sort((a, b) =>
    a.startsAt.localeCompare(b.startsAt),
  );

  const byDay = new Map<string, CalendarItem[]>();
  for (const item of items) {
    const key = dayKeyFormat.format(new Date(item.startsAt));
    byDay.set(key, [...(byDay.get(key) ?? []), item]);
  }

  const monthHref = (delta: number) => {
    const target = new Date(Date.UTC(year, monthNumber - 1 + delta, 1));
    return `/portal/student/calendar?month=${target.getUTCFullYear()}-${pad(target.getUTCMonth() + 1)}`;
  };

  const tabs = [
    { key: "month", label: "Month" },
    { key: "week", label: "Week" },
    { key: "upcoming", label: "Upcoming" },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Student & Parent Portal"
        title="Calendar"
        description={`Classes and academy events for ${student.fullName}. All times are India Standard Time.`}
        actions={
          <div className="flex flex-wrap gap-1.5 rounded-pill bg-white p-1 shadow-warm-sm ring-1 ring-line">
            {tabs.map((tab) => (
              <Link
                key={tab.key}
                href={`/portal/student/calendar${tab.key === "month" ? "" : `?view=${tab.key}`}`}
                className={`rounded-pill px-3.5 py-1.5 text-[0.8125rem] font-semibold transition-colors ${
                  mode === tab.key
                    ? "bg-brand text-white"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {tab.label}
              </Link>
            ))}
          </div>
        }
      />

      {mode === "month" && (
        <div className="mt-6">
          <Panel
            title={monthLabelFormat.format(new Date(Date.UTC(year, monthNumber - 1, 15)))}
            description="Classes, holidays, examinations and performances."
            action={
              <div className="flex items-center gap-2">
                <Link
                  href={monthHref(-1)}
                  className="rounded-pill border border-line px-3 py-1.5 text-[0.8125rem] font-semibold text-ink hover:border-brand"
                >
                  ←
                </Link>
                <Link
                  href="/portal/student/calendar"
                  className="rounded-pill border border-line px-3 py-1.5 text-[0.8125rem] font-semibold text-ink hover:border-brand"
                >
                  Today
                </Link>
                <Link
                  href={monthHref(1)}
                  className="rounded-pill border border-line px-3 py-1.5 text-[0.8125rem] font-semibold text-ink hover:border-brand"
                >
                  →
                </Link>
              </div>
            }
          >
            <div className="grid grid-cols-7 border-b border-line bg-cream/60">
              {weekdayLabels.map((label) => (
                <div
                  key={label}
                  className="px-2 py-2 text-center text-[0.625rem] font-semibold uppercase tracking-[0.08em] text-ink-muted"
                >
                  <span className="hidden sm:inline">{label}</span>
                  <span className="sm:hidden">{label[0]}</span>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {cells.map((cell) => {
                const dayItems = byDay.get(cell.key) ?? [];
                const isToday = cell.key === todayKey;
                return (
                  <div
                    key={cell.key}
                    className={`min-h-[5.5rem] border-b border-r border-line p-1.5 last:border-r-0 sm:min-h-[7rem] sm:p-2 ${
                      cell.inMonth ? "bg-white" : "bg-cream/40"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`grid h-6 w-6 place-items-center rounded-full text-[0.75rem] font-semibold ${
                          isToday
                            ? "bg-brand text-white"
                            : cell.inMonth
                              ? "text-ink"
                              : "text-ink-muted/60"
                        }`}
                      >
                        {cell.day}
                      </span>
                      {dayItems.length > 2 && (
                        <span className="text-[0.625rem] font-semibold text-ink-muted">
                          +{dayItems.length - 2}
                        </span>
                      )}
                    </div>
                    <ul className="mt-1 space-y-1">
                      {dayItems.slice(0, 2).map((item) => (
                        <li key={`${item.source}-${item.id}`}>
                          <Link
                            href={item.source === "class" ? "/portal/student/classes" : "#"}
                            className={`block truncate rounded px-1 py-0.5 text-[0.6875rem] leading-tight ${
                              item.kind === "class"
                                ? "bg-leaf/50 text-sage"
                                : "bg-peach/60 text-ink"
                            }`}
                            title={item.title}
                          >
                            {!item.allDay && (
                              <span className="font-semibold">
                                {formatTime(item.startsAt)}{" "}
                              </span>
                            )}
                            {item.title}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </Panel>
        </div>
      )}

      {mode === "week" && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {weekDays.map((key) => {
            const dayItems = byDay.get(key) ?? [];
            return (
              <Panel
                key={key}
                title={formatDay(`${key}T12:00:00+05:30`)}
                description={key === todayKey ? "Today" : undefined}
              >
                {dayItems.length === 0 ? (
                  <p className="px-5 py-6 text-center text-[0.8125rem] text-ink-muted">
                    Nothing scheduled
                  </p>
                ) : (
                  <ul className="divide-y divide-line">
                    {dayItems.map((item) => (
                      <li key={`${item.source}-${item.id}`} className="px-5 py-3">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[0.8125rem] font-semibold text-ink">
                            {item.allDay ? "All day" : formatTime(item.startsAt)}
                          </p>
                          <Badge tone={kindTone[item.kind] ?? "outline"}>
                            {kindLabel[item.kind] ?? item.kind}
                          </Badge>
                        </div>
                        <p className="mt-1 text-[0.8125rem] text-ink-muted">{item.title}</p>
                        {item.location && (
                          <p className="text-[0.75rem] text-ink-muted/80">{item.location}</p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
            );
          })}
        </div>
      )}

      {mode === "upcoming" && (
        <div className="mt-6">
          <Panel title="Next 60 days" description="Grouped by day, all times IST.">
            {items.length === 0 ? (
              <div className="p-4">
                <EmptyState
                  icon="calendar"
                  title="Nothing on the calendar"
                  description="Scheduled classes and academy events for the next 60 days will appear here."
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
                          <Badge tone={kindTone[item.kind] ?? "outline"}>
                            {kindLabel[item.kind] ?? item.kind}
                          </Badge>
                          {item.location && (
                            <span className="text-[0.75rem] text-ink-muted">
                              {item.location}
                            </span>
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
      )}

      <p className="mt-4 flex flex-wrap items-center gap-3 text-[0.75rem] text-ink-muted">
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="h-2 w-2 rounded-full bg-leaf" /> Class
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="h-2 w-2 rounded-full bg-peach" /> Academy event
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="h-2 w-2 rounded-full bg-brand" /> Today
        </span>
      </p>
    </>
  );
}
