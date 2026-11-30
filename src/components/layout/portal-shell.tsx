"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PropertyLogo } from "@/components/media/property-photo";
import { PortalBell } from "@/components/notifications/portal-bell";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { useResidenceStore } from "@/store/use-residence-store";
import { cn } from "@/lib/utils";

type PortalShellProps = {
  children: React.ReactNode;
  variant: "applicant" | "resident";
  nav: Array<{ href: string; label: string; match?: string }>;
  /** Routes whose content uses the full desktop width; every other page keeps a narrow column. */
  wideRoutes?: string[];
};

export function PortalShell({ children, variant, nav, wideRoutes = [] }: PortalShellProps) {
  const locale = useResidenceStore((s) => s.locale);
  const pathname = usePathname();
  const t = getDictionary(locale);
  const width = "max-w-6xl";
  const mainWidth = wideRoutes.includes(pathname) ? "max-w-6xl" : "max-w-3xl";

  return (
    <div className="flex min-h-full flex-1 flex-col bg-[var(--brand-warm)]">
      <header className="sticky top-0 z-20 border-b border-[var(--border)] border-t-[3px] border-t-[var(--brand-lime)] bg-[var(--surface)]">
        <div className={cn("mx-auto flex items-center justify-between px-4 py-3", width)}>
          <div className="flex min-w-0 items-center gap-2">
            <PropertyLogo className="h-8 w-[4.75rem]" />
            <div className="min-w-0">
              <div className="text-[11px] font-medium uppercase tracking-wide text-[var(--brand-petrol)]">
                {t.brand}
              </div>
              <div className="truncate text-sm font-semibold text-[var(--foreground)]">
                {variant === "applicant" ? t.applicant.title : t.resident.title}
              </div>
            </div>
          </div>
          <PortalBell role={variant} />
        </div>
        <nav
          className={cn(
            "mx-auto flex gap-1 overflow-x-auto px-3 pb-2 md:flex-wrap md:overflow-visible",
            width,
          )}
        >
          {nav.map((item) => {
            const active =
              item.href === "/applicant" || item.href === "/resident"
                ? pathname === item.href
                : pathname.startsWith(item.match ?? item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "min-h-10 shrink-0 rounded-md px-3 py-2 text-sm transition-colors",
                  active
                    ? "bg-[var(--accent-soft)] font-medium text-[var(--accent)]"
                    : "text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>
      <main className={cn("mx-auto w-full flex-1 px-4 py-5 pb-28", mainWidth)}>{children}</main>
    </div>
  );
}
