"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import { PropertyLogo } from "@/components/media/property-photo";
import { MobileNav } from "@/components/layout/mobile-nav";
import { PortalBell } from "@/components/notifications/portal-bell";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { useResidenceStore } from "@/store/use-residence-store";
import { cn } from "@/lib/utils";

type PortalShellProps = {
  children: React.ReactNode;
  variant: "applicant" | "resident";
  nav: Array<{ href: string; label: string; match?: string; icon?: LucideIcon }>;
  /** Routes whose content uses the full desktop width; every other page keeps a narrow column. */
  wideRoutes?: string[];
};

export function PortalShell({ children, variant, nav, wideRoutes = [] }: PortalShellProps) {
  const locale = useResidenceStore((s) => s.locale);
  const pathname = usePathname();
  const t = getDictionary(locale);
  const width = "max-w-6xl";
  const mainWidth = wideRoutes.includes(pathname) ? "max-w-6xl" : "max-w-3xl";
  const title = variant === "applicant" ? t.applicant.title : t.resident.title;

  const items = nav.map((item) => ({
    ...item,
    active:
      item.href === "/applicant" || item.href === "/resident"
        ? pathname === item.href
        : pathname.startsWith(item.match ?? item.href),
  }));
  const current = items.find((item) => item.active);

  return (
    <div className="flex min-h-full flex-1 flex-col bg-[var(--brand-warm)]">
      <header className="sticky top-0 z-20 border-b border-[var(--border)] border-t-[3px] border-t-[var(--brand-lime)] bg-[var(--surface)]">
        <div className={cn("mx-auto flex items-center justify-between gap-1 px-2 py-2 md:px-4 md:py-3", width)}>
          <div className="flex min-w-0 items-center gap-1 md:gap-2">
            <MobileNav items={items} eyebrow={t.brand} title={title} />
            <PropertyLogo className="h-8 w-[4.75rem] shrink-0" />
            <div className="min-w-0 pl-1 md:pl-0">
              <div className="truncate text-[11px] font-medium uppercase tracking-wide text-[var(--brand-petrol)]">
                <span className="md:hidden">{title}</span>
                <span className="hidden md:inline">{t.brand}</span>
              </div>
              <div className="truncate text-sm font-semibold text-[var(--foreground)]">
                <span className="md:hidden">{current?.label ?? title}</span>
                <span className="hidden md:inline">{title}</span>
              </div>
            </div>
          </div>
          <PortalBell role={variant} />
        </div>
        <nav className={cn("mx-auto hidden flex-wrap gap-1 px-3 pb-2 md:flex", width)}>
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "min-h-10 shrink-0 rounded-md px-3 py-2 text-sm transition-colors",
                item.active
                  ? "bg-[var(--accent-soft)] font-medium text-[var(--accent)]"
                  : "text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]",
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className={cn("mx-auto w-full flex-1 px-4 py-5 pb-24 md:pb-28", mainWidth)}>{children}</main>
    </div>
  );
}
