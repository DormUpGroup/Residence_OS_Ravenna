"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { useResidenceStore } from "@/store/use-residence-store";
import { cn } from "@/lib/utils";

type PortalShellProps = {
  children: React.ReactNode;
  variant: "applicant" | "resident";
  nav: Array<{ href: string; label: string; match?: string }>;
};

export function PortalShell({ children, variant, nav }: PortalShellProps) {
  const locale = useResidenceStore((s) => s.locale);
  const property = useResidenceStore((s) => s.property);
  const pathname = usePathname();
  const t = getDictionary(locale);

  return (
    <div className="flex min-h-full flex-1 flex-col bg-[var(--background)]">
      <header className="sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto flex max-w-lg items-center justify-between px-4 py-3">
          <div>
            <div className="text-[11px] font-medium uppercase tracking-wide text-[var(--accent)]">
              {property.shortName}
            </div>
            <div className="text-sm font-semibold text-[var(--foreground)]">
              {variant === "applicant" ? t.applicant.title : t.resident.title}
            </div>
          </div>
          <div className="rounded-md bg-[var(--accent-soft)] px-2 py-1 text-[10px] font-medium text-[var(--accent)]">
            {t.brand}
          </div>
        </div>
        <nav className="mx-auto flex max-w-lg gap-1 overflow-x-auto px-3 pb-2">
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
      <main className="mx-auto w-full max-w-lg flex-1 px-4 py-5 pb-28">{children}</main>
    </div>
  );
}
