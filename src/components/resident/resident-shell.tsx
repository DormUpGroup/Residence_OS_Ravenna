"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FileText,
  Home,
  MessageCircle,
  UserRound,
  Wrench,
} from "lucide-react";
import { PortalBell } from "@/components/notifications/portal-bell";
import { PropertyLogo } from "@/components/media/property-photo";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { useResidenceStore } from "@/store/use-residence-store";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/resident", labelKey: "home" as const, icon: Home, exact: true },
  { href: "/resident/requests", labelKey: "requests" as const, icon: Wrench },
  { href: "/resident/messages", labelKey: "messages" as const, icon: MessageCircle },
  { href: "/resident/documents", labelKey: "documents" as const, icon: FileText },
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
          {NAV.map(({ href, labelKey, icon: Icon, exact }) => {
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
                {t.nav[labelKey]}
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
          <div className="mx-auto grid max-w-lg grid-cols-5">
            {NAV.map(({ href, labelKey, icon: Icon, exact }) => {
              const active = isActive(pathname, href, exact);
              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 text-[10px] transition-colors",
                    active
                      ? "text-[var(--accent)]"
                      : "text-[var(--muted)] hover:text-[var(--foreground)]",
                  )}
                >
                  <Icon className={cn("h-5 w-5", active && "stroke-[2.25]")} />
                  <span className="font-medium">{t.nav[labelKey]}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
