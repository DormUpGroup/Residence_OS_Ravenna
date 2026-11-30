"use client";

import Link from "next/link";
import { useMemo } from "react";
import { usePathname } from "next/navigation";
import {
  BedDouble,
  Bell,
  ClipboardList,
  FileText,
  Home,
  Inbox,
  PanelLeftClose,
  PanelLeftOpen,
  Plug,
  Receipt,
  Settings,
  Users,
  Wrench,
} from "lucide-react";
import { PropertyLogo } from "@/components/media/property-photo";
import { Button } from "@/components/ui/button";
import { unreadByCategory } from "@/lib/nav-unread";
import { secretariatDaysLabel } from "@/lib/property-labels";
import { useResidenceStore } from "@/store/use-residence-store";
import { cn } from "@/lib/utils";

export const manageNav = [
  { href: "/manage", labelIt: "Panoramica", labelEn: "Overview", icon: Home },
  { href: "/manage/inbox", labelIt: "Inbox", labelEn: "Inbox", icon: Inbox },
  {
    href: "/manage/applications",
    labelIt: "Candidature",
    labelEn: "Applications",
    icon: ClipboardList,
  },
  {
    href: "/manage/occupancy",
    labelIt: "Occupazione",
    labelEn: "Occupancy",
    icon: BedDouble,
  },
  {
    href: "/manage/residents",
    labelIt: "Residenti",
    labelEn: "Residents",
    icon: Users,
  },
  {
    href: "/manage/contracts",
    labelIt: "Contratti & Documenti",
    labelEn: "Contracts & Documents",
    icon: FileText,
  },
  {
    href: "/manage/payments",
    labelIt: "Pagamenti",
    labelEn: "Payments",
    icon: Receipt,
  },
  {
    href: "/manage/operations",
    labelIt: "Operazioni",
    labelEn: "Operations",
    icon: Wrench,
  },
  {
    href: "/manage/announcements",
    labelIt: "Avvisi",
    labelEn: "Announcements",
    icon: Bell,
  },
  {
    href: "/manage/integrations",
    labelIt: "Integrazioni",
    labelEn: "Integrations",
    icon: Plug,
  },
  {
    href: "/manage/settings",
    labelIt: "Impostazioni",
    labelEn: "Settings",
    icon: Settings,
  },
];

/** Unread news per manage menu item (shared by the sidebar and the mobile menu). */
export function useManageNavCounts(): Record<string, number> {
  const unreadMessages = useResidenceStore((s) =>
    s.conversations.reduce((sum, c) => sum + c.unreadCount, 0),
  );
  const notifications = useResidenceStore((s) => s.notifications);
  return useMemo(
    () => ({ ...unreadByCategory(notifications), "/manage/inbox": unreadMessages }),
    [notifications, unreadMessages],
  );
}

export function ManageSidebar() {
  const pathname = usePathname();
  const locale = useResidenceStore((s) => s.locale);
  const property = useResidenceStore((s) => s.property);
  const collapsed = useResidenceStore((s) => s.sidebarCollapsed);
  const setSidebarCollapsed = useResidenceStore((s) => s.setSidebarCollapsed);
  const counts = useManageNavCounts();

  return (
    <aside
      className={cn(
        "hidden h-full shrink-0 flex-col border-r border-[var(--border)] bg-[var(--surface)] md:flex",
        collapsed ? "w-[64px]" : "w-56",
      )}
    >
      <div className="flex items-center justify-between gap-1 border-b border-[var(--border)] border-t-[3px] border-t-[var(--brand-lime)] px-3 py-3">
        {!collapsed ? (
          <div className="flex min-w-0 items-center gap-2">
            <PropertyLogo className="h-8 w-[4.5rem]" preload />
            <div className="min-w-0">
              <div className="text-[10px] font-medium uppercase tracking-wide text-[var(--muted)]">
                Residence OS
              </div>
              <div className="truncate text-xs font-semibold">{property.shortName}</div>
            </div>
          </div>
        ) : (
          <PropertyLogo className="mx-auto h-7 w-7" />
        )}
        <Button
          size="icon"
          variant="ghost"
          className="shrink-0"
          onClick={() => setSidebarCollapsed(!collapsed)}
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4 w-4" />
          ) : (
            <PanelLeftClose className="h-4 w-4" />
          )}
        </Button>
      </div>

      <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto p-2">
        {manageNav.map(({ href, labelIt, labelEn, icon: Icon }) => {
          const active =
            href === "/manage" ? pathname === "/manage" : pathname.startsWith(href);
          const count = counts[href] ?? 0;
          return (
            <Link
              key={href}
              href={href}
              title={locale === "it" ? labelIt : labelEn}
              className={cn(
                "relative flex items-center gap-2 rounded-md px-2.5 py-2 text-sm text-[var(--muted)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]",
                active && "bg-[var(--accent-soft)] text-[var(--accent)]",
                collapsed && "justify-center px-0",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!collapsed ? (
                <span className="flex min-w-0 flex-1 items-center justify-between gap-2">
                  <span className="truncate">{locale === "it" ? labelIt : labelEn}</span>
                  {count > 0 ? (
                    <span
                      className="rounded-md bg-[var(--accent)] px-1.5 text-[10px] font-medium text-white"
                      aria-label={locale === "it" ? `${count} non letti` : `${count} unread`}
                    >
                      {count}
                    </span>
                  ) : null}
                </span>
              ) : count > 0 ? (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[var(--accent)]" />
              ) : null}
            </Link>
          );
        })}
      </nav>

      {!collapsed ? (
        <div className="border-t border-[var(--border)] p-3 text-[11px] text-[var(--muted)]">
          {property.operator}
          <br />
          {secretariatDaysLabel(locale)} · {property.secretariat.hours}
        </div>
      ) : null}
    </aside>
  );
}
