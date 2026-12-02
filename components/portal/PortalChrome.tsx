"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { LogoLockup } from "@/components/site/Logo";
import { cn } from "@/lib/cn";
import {
  NavIcon,
  portalNames,
  type NavGroup,
  type NavItem,
  type PortalKey,
} from "@/lib/portal/nav";

/**
 * The portal chrome: left sidebar, top header, mobile drawer.
 *
 * One component for all three portals so the layout cannot drift. The only
 * differences are the navigation groups and the account details passed in.
 */

type StudentOption = { id: string; fullName: string; level: string };

type Props = {
  portal: PortalKey;
  userName: string;
  userEmail: string;
  roleLabel: string;
  groups: NavGroup[];
  notificationCount: number;
  announceHref: string;
  profileHref: string;
  students?: StudentOption[];
  selectedStudentId?: string;
  children: ReactNode;
};

function isActive(pathname: string, item: NavItem): boolean {
  if (!item.slug) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function currentTitle(groups: NavGroup[], pathname: string): string {
  const match = groups
    .flatMap((group) => group.items)
    .filter((item) => isActive(pathname, item))
    .sort((a, b) => b.href.length - a.href.length)[0];
  return match?.label ?? portalNames.student;
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function NavList({
  groups,
  pathname,
  onNavigate,
}: {
  groups: NavGroup[];
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Portal" className="flex flex-col gap-1 px-3 pb-6">
      {groups.map((group) => (
        <div key={group.label}>
          <p className="px-3 pb-1.5 pt-4 text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-ink-muted/70">
            {group.label}
          </p>
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const active = isActive(pathname, item);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group relative flex items-center gap-2.5 rounded-xl py-2 pl-3 pr-2.5 text-[0.8438rem] font-medium transition-colors",
                      active
                        ? "bg-brand/12 text-brand-deep"
                        : "text-ink-muted hover:bg-cream hover:text-ink",
                    )}
                  >
                    {active && (
                      <span
                        aria-hidden
                        className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-pill bg-brand"
                      />
                    )}
                    <NavIcon
                      name={item.icon}
                      className={cn(
                        "h-[1.05rem] w-[1.05rem] flex-none",
                        active ? "text-brand-deep" : "text-ink-muted/80 group-hover:text-ink",
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function SidebarFooter({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="mt-auto border-t border-line px-3 py-4">
      <Link
        href="/"
        onClick={onNavigate}
        className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[0.8125rem] font-medium text-ink-muted transition-colors hover:text-brand-deep"
      >
        ← Back to website
      </Link>
      <p className="px-2 pt-2 text-[0.6875rem] leading-relaxed text-ink-muted/80">
        Private portal · SriKeys Academy
      </p>
    </div>
  );
}

function Brand({ portal }: { portal: PortalKey }) {
  return (
    <div className="flex flex-col gap-2.5 border-b border-line px-5 py-5">
      <Link href="/" aria-label="SriKeys Academy home" className="rounded-lg">
        <LogoLockup variant="prominent" />
      </Link>
      <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
        {portalNames[portal]}
      </p>
    </div>
  );
}

export function PortalChrome({
  portal,
  userName,
  userEmail,
  roleLabel,
  groups,
  notificationCount,
  announceHref,
  profileHref,
  students,
  selectedStudentId,
  children,
}: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const title = currentTitle(groups, pathname);
  const showSwitcher = Boolean(students && students.length > 1);

  return (
    <div className="min-h-screen bg-cream lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] print:block print:bg-white">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-line bg-white/70 backdrop-blur-sm lg:flex print:hidden">
        <Brand portal={portal} />
        <div className="flex-1 overflow-y-auto">
          <NavList groups={groups} pathname={pathname} />
        </div>
        <SidebarFooter />
      </aside>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden print:hidden">
          <button
            aria-label="Close navigation"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-ink/40 backdrop-blur-sm"
          />
          <div className="relative flex h-full w-[18rem] max-w-[86vw] flex-col bg-white shadow-warm-lg">
            <Brand portal={portal} />
            <div className="flex-1 overflow-y-auto">
              <NavList
                groups={groups}
                pathname={pathname}
                onNavigate={() => setOpen(false)}
              />
            </div>
            <SidebarFooter onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}

      <div className="flex min-h-screen flex-col print:block print:min-h-0">
        <header className="sticky top-0 z-30 border-b border-line bg-cream/90 backdrop-blur-md print:hidden">
          <div className="flex min-h-[4.25rem] items-center gap-3 px-4 py-2 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Open navigation"
              aria-expanded={open}
              className="grid h-10 w-10 flex-none place-items-center rounded-full border border-line bg-white text-ink shadow-warm-sm transition-colors hover:border-brand lg:hidden"
            >
              <NavIcon name="menu" className="h-5 w-5" />
            </button>

            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-[1.0625rem] font-semibold leading-tight tracking-[-0.01em] text-ink">
                {title}
              </p>
              <p className="hidden truncate text-[0.75rem] text-ink-muted sm:block">
                {portalNames[portal]} · {roleLabel}
              </p>
            </div>

            {showSwitcher && (
              <form
                action="/api/auth/select-student"
                method="post"
                className="hidden items-center gap-2 rounded-pill border border-line bg-white px-3 py-1.5 shadow-warm-sm md:flex"
              >
                <label
                  htmlFor="student-switch"
                  className="text-[0.625rem] font-semibold uppercase tracking-[0.1em] text-ink-muted"
                >
                  Viewing
                </label>
                <select
                  id="student-switch"
                  name="student_id"
                  defaultValue={selectedStudentId}
                  onChange={(event) => event.currentTarget.form?.requestSubmit()}
                  className="max-w-[9.5rem] cursor-pointer bg-transparent text-[0.8125rem] font-semibold text-ink focus:outline-none"
                >
                  {students?.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.fullName}
                    </option>
                  ))}
                </select>
                <input type="hidden" name="return_to" value={pathname} />
                <button type="submit" className="sr-only">
                  Switch student
                </button>
              </form>
            )}

            <Link
              href={announceHref}
              aria-label={
                notificationCount > 0
                  ? `${notificationCount} announcement${notificationCount === 1 ? "" : "s"}`
                  : "Announcements"
              }
              className="relative grid h-10 w-10 flex-none place-items-center rounded-full border border-line bg-white text-ink-muted shadow-warm-sm transition-colors hover:border-brand hover:text-brand-deep"
            >
              <NavIcon name="bell" className="h-[1.1rem] w-[1.1rem]" />
              {notificationCount > 0 && (
                <span className="absolute -right-1 -top-1 grid h-[1.1rem] min-w-[1.1rem] place-items-center rounded-full bg-brand px-1 text-[0.625rem] font-bold leading-none text-white">
                  {notificationCount}
                </span>
              )}
            </Link>

            <details className="group relative">
              <summary className="flex cursor-pointer list-none items-center gap-2.5 rounded-pill border border-line bg-white py-1.5 pl-1.5 pr-2.5 shadow-warm-sm transition-colors hover:border-brand [&::-webkit-details-marker]:hidden">
                <span className="grid h-8 w-8 flex-none place-items-center rounded-full bg-brand/15 text-[0.75rem] font-bold text-brand-deep">
                  {initials(userName)}
                </span>
                <span className="hidden max-w-[8.5rem] text-left sm:block">
                  <span className="block truncate text-[0.8125rem] font-semibold leading-tight text-ink">
                    {userName}
                  </span>
                  <span className="block truncate text-[0.6875rem] text-ink-muted">
                    {roleLabel}
                  </span>
                </span>
                <NavIcon
                  name="chevron"
                  className="h-3.5 w-3.5 flex-none text-ink-muted transition-transform group-open:rotate-180"
                />
              </summary>

              <div className="absolute right-0 top-[calc(100%+0.5rem)] z-40 w-64 rounded-2xl border border-line bg-white p-2 shadow-warm">
                <div className="px-2.5 py-2">
                  <p className="truncate text-[0.8125rem] font-semibold text-ink">
                    {userName}
                  </p>
                  <p className="truncate text-[0.75rem] text-ink-muted">{userEmail}</p>
                </div>
                <div className="my-1 h-px bg-line" />
                <Link
                  href={profileHref}
                  className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-[0.8125rem] text-ink-muted transition-colors hover:bg-cream hover:text-ink"
                >
                  <NavIcon name="profile" className="h-4 w-4" />
                  Profile & preferences
                </Link>
                <form action="/api/auth/logout" method="post">
                  <button
                    type="submit"
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[0.8125rem] text-ink-muted transition-colors hover:bg-cream hover:text-brand-deep"
                  >
                    <NavIcon name="logout" className="h-4 w-4" />
                    Sign out
                  </button>
                </form>
              </div>
            </details>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1180px] flex-1 px-4 py-7 sm:px-6 lg:px-8 lg:py-9 print:max-w-none print:p-0">
          {children}
        </main>

        <footer className="border-t border-line px-4 py-5 sm:px-6 lg:px-8 print:hidden">
          <div className="mx-auto flex w-full max-w-[1180px] flex-wrap items-center justify-between gap-2 text-[0.6875rem] text-ink-muted">
            <p>© {new Date().getFullYear()} SriKeys Academy · Private portal</p>
            <p>{portalNames[portal]}</p>
          </div>
        </footer>
      </div>
    </div>
  );
}
