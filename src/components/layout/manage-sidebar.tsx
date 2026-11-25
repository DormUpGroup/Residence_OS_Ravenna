"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BedDouble,
  ClipboardList,
  Home,
  Inbox,
  MessageSquareWarning,
  Receipt,
  Users,
  Wrench,
} from "lucide-react";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { useResidenceStore } from "@/store/use-residence-store";
import { cn } from "@/lib/utils";

const items = [
  { href: "/manage", labelKey: "overview" as const, icon: Home },
  { href: "/manage#inventory", labelKey: "inventory" as const, icon: BedDouble },
  { href: "/manage#applications", labelKey: "applications" as const, icon: ClipboardList },
  { href: "/manage#residents", labelKey: "residents" as const, icon: Users },
  { href: "/manage#inbox", labelKey: "inbox" as const, icon: Inbox },
  { href: "/manage#maintenance", labelKey: "maintenance" as const, icon: Wrench },
  { href: "/manage#payments", labelKey: "payments" as const, icon: Receipt },
  { href: "/manage#tasks", labelKey: "tasks" as const, icon: MessageSquareWarning },
];

export function ManageSidebar() {
  const pathname = usePathname();
  const locale = useResidenceStore((s) => s.locale);
  const property = useResidenceStore((s) => s.property);
  const t = getDictionary(locale);

  return (
    <aside className="hidden h-full w-56 shrink-0 flex-col border-r border-[var(--border)] bg-[var(--surface)] md:flex">
      <div className="border-b border-[var(--border)] px-4 py-4">
        <div className="text-xs font-medium uppercase tracking-wide text-[var(--accent)]">
          {t.brand}
        </div>
        <div className="mt-1 text-sm font-semibold text-[var(--foreground)]">
          {property.shortName}
        </div>
        <div className="text-xs text-[var(--muted)]">{property.operator}</div>
      </div>
      <nav className="flex flex-1 flex-col gap-0.5 p-2">
        {items.map(({ href, labelKey, icon: Icon }) => {
          const active = href === "/manage" && pathname === "/manage";
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-2 rounded-md px-2.5 py-2 text-sm text-[var(--muted)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]",
                active && "bg-[var(--accent-soft)] text-[var(--accent)]",
              )}
            >
              <Icon className="h-4 w-4" />
              {t.nav[labelKey]}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-[var(--border)] p-3 text-[11px] text-[var(--muted)]">
        {property.secretariat.days}
        <br />
        {property.secretariat.hours}
      </div>
    </aside>
  );
}
