"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  Megaphone,
  FileText,
  Home,
  MessageCircle,
  Receipt,
  UserRound,
  Wrench,
} from "lucide-react";
import { useEffect, useMemo } from "react";
import { PortalBell } from "@/components/notifications/portal-bell";
import { unreadCountsForResident } from "@/lib/nav-unread";
import { PropertyLogo } from "@/components/media/property-photo";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { useResidenceStore } from "@/store/use-residence-store";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/resident", labelKey: "home" as const, icon: Home, exact: true },
  { href: "/resident/accommodation", labelKey: "accommodation" as const, icon: Building2, own: true },
  { href: "/resident/payments", labelKey: "payments" as const, icon: Receipt },
  { href: "/resident/requests", labelKey: "requests" as const, icon: Wrench },
  { href: "/resident/messages", labelKey: "messages" as const, icon: MessageCircle },
  { href: "/resident/documents", labelKey: "documents" as const, icon: FileText },
  { href: "/resident/announcements", labelKey: "announcements" as const, icon: Megaphone },
  { href: "/resident/profile", labelKey: "profile" as const, icon: UserRound },
];

function isActive(pathname: string, href: string, exact?: boolean) {
  return exact
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);
}

export function ResidentShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const locale = useResidenceStore((s) => s.locale);
  const t = getDictionary(locale);
  const notifications = useResidenceStore((s) => s.notifications);
  const residentId = useResidenceStore((s) => s.activeResidentId);
  // Unread news per menu item; it stays until the item inside the page is clicked.
  const counts = useMemo(
    () => unreadCountsForResident(notifications, residentId),
    [notifications, residentId],
  );

  // Pages without a list of items to click simply clear their counter once opened;
  // payments, requests and announcements keep it until the item itself is clicked.
  const markCategoryRead = useResidenceStore((s) => s.markCategoryNotificationsRead);
  useEffect(() => {
    const opened = ["/resident/accommodation", "/resident/renewal", "/resident/guide", "/resident/profile", "/resident/documents", "/resident/messages"].find(
      (p) => pathname === p || pathname.startsWith(`${p}/`),
    );
    if (!opened) return;
    const category = opened === "/resident/renewal" || opened === "/resident/guide" ? "/resident/accommodation" : opened;
    markCategoryRead(category);
  }, [pathname, notifications, markCategoryRead]);

  return (
    <div className="flex min-h-full flex-1 bg-[var(--brand-warm)]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-56 flex-col overflow-y-auto border-r border-[var(--border)] border-t-[3px] border-t-[var(--brand-lime)] bg-[var(--surface)] md:flex">
        <div className="flex items-center gap-2 border-b border-[var(--border)] px-4 py-3">
          <PropertyLogo className="h-8 w-[4.75rem]" />
          <div className="min-w-0">
            <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--brand-petrol)]">
              {t.brand}
            </div>
            <div className="truncate text-sm font-semibold text-[var(--foreground)]">
              {t.resident.title}
            </div>
          </div>
        </div>
        <nav className="flex flex-1 flex-col gap-0.5 p-2">
          {NAV.map(({ href, labelKey, icon: Icon, exact, own }) => {
            const active = isActive(pathname, href, exact);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm transition-colors",
                  active
                    ? "bg-[var(--accent-soft)] font-medium text-[var(--accent)]"
                    : "text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]",
                )}
              >
                <Icon className={cn("h-4 w-4 shrink-0", active && "stroke-[2.25]")} />
                <span className="min-w-0 flex-1 truncate">
                  {own ? t.resident.myAccommodation : t.nav[labelKey]}
                </span>
                {counts[href] ? (
                  <span
                    className="rounded-md bg-[var(--accent)] px-1.5 text-[10px] font-medium text-white"
                    aria-label={locale === "it" ? `${counts[href]} non letti` : `${counts[href]} unread`}
                  >
                    {counts[href]}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col md:pl-56">
        <header className="sticky top-0 z-20 border-b border-[var(--border)] border-t-[3px] border-t-[var(--brand-lime)] bg-[var(--surface)] md:border-t-0">
          <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-3 md:px-6">
            <div className="flex min-w-0 items-center gap-2 md:hidden">
              <PropertyLogo className="h-8 w-[4.75rem]" />
              <div className="min-w-0">
                <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--brand-petrol)]">
                  {t.brand}
                </div>
                <div className="truncate text-sm font-semibold text-[var(--foreground)]">
                  {t.resident.title}
                </div>
              </div>
            </div>
            <div className="hidden min-w-0 md:block">
              <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--brand-petrol)]">
                {t.brand}
              </div>
              <div className="truncate text-sm font-semibold text-[var(--foreground)]">
                {t.resident.title}
              </div>
            </div>
            <div className="ml-auto">
              <PortalBell role="resident" />
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-4 pb-28 md:px-6 md:py-6 md:pb-8">
          {children}
        </main>

        <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border)] bg-[var(--surface)] pb-[env(safe-area-inset-bottom)] md:hidden">
          <div className="mx-auto flex max-w-2xl overflow-x-auto">
            {NAV.map(({ href, labelKey, icon: Icon, exact, own }) => {
              const active = isActive(pathname, href, exact);
              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "flex min-h-14 min-w-[4.5rem] flex-1 flex-col items-center justify-center gap-0.5 px-1 text-[10px] transition-colors",
                    active
                      ? "text-[var(--accent)]"
                      : "text-[var(--muted)] hover:text-[var(--foreground)]",
                  )}
                >
                  <span className="relative">
                    <Icon className={cn("h-5 w-5", active && "stroke-[2.25]")} />
                    {counts[href] ? (
                      <span className="absolute -right-2 -top-1 min-w-4 rounded-full bg-[var(--accent)] px-1 text-[9px] font-medium leading-4 text-white">
                        {counts[href]}
                      </span>
                    ) : null}
                  </span>
                  <span className="font-medium">{own ? t.resident.myAccommodation : t.nav[labelKey]}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
