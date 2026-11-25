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

export function ResidentShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const locale = useResidenceStore((s) => s.locale);
  const t = getDictionary(locale);

  return (
    <div className="flex min-h-full flex-1 flex-col bg-[var(--brand-warm)]">
      <header className="sticky top-0 z-20 border-b border-[var(--border)] border-t-[3px] border-t-[var(--brand-lime)] bg-[var(--surface)]">
        <div className="mx-auto flex w-full max-w-lg items-center justify-between px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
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
        </div>
      </header>

      <main className="mx-auto w-full max-w-lg flex-1 px-4 py-4 pb-28">
        {children}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border)] bg-[var(--surface)] pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {NAV.map(({ href, labelKey, icon: Icon, exact }) => {
            const active = exact
              ? pathname === href
              : pathname === href || pathname.startsWith(`${href}/`);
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
  );
}
