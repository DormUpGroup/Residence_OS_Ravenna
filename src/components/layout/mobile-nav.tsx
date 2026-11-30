"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Menu, X, type LucideIcon } from "lucide-react";
import { PropertyLogo } from "@/components/media/property-photo";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { useResidenceStore } from "@/store/use-residence-store";
import { cn } from "@/lib/utils";

export type MobileNavItem = {
  href: string;
  label: string;
  icon?: LucideIcon;
  count?: number;
  active: boolean;
};

/**
 * Burger button plus a left-side navigation sheet, shown below `md` only.
 * The sheet is portaled to <body> so sticky headers (their own stacking
 * context) cannot clip it or put it under the floating role switcher.
 */
export function MobileNav({
  items,
  eyebrow,
  title,
  footer,
  className,
}: {
  items: MobileNavItem[];
  eyebrow: string;
  title: string;
  footer?: React.ReactNode;
  className?: string;
}) {
  const pathname = usePathname();
  const locale = useResidenceStore((s) => s.locale);
  const t = getDictionary(locale);
  // Remember the page the menu was opened on: navigating anywhere closes it
  // without an effect that resets state.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const close = () => setOpenOn(null);
  const unread = items.some((item) => (item.count ?? 0) > 0);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenOn(null);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        aria-label={t.nav.openMenu}
        aria-expanded={open}
        onClick={() => setOpenOn(pathname)}
        className={cn(
          "relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-[var(--foreground)] transition-colors hover:bg-[var(--surface-muted)] md:hidden",
          className,
        )}
      >
        <Menu className="h-5 w-5" />
        {unread ? (
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[var(--accent)]" />
        ) : null}
      </button>

      {open
        ? createPortal(
            <div className="fixed inset-0 z-[60] flex md:hidden">
              <button
                type="button"
                aria-label={t.nav.closeMenu}
                className="absolute inset-0 bg-stone-900/25"
                onClick={close}
              />
              <aside
                role="dialog"
                aria-modal="true"
                aria-label={title}
                className="relative z-10 flex h-full max-h-dvh w-[min(20rem,85vw)] flex-col border-r border-[var(--border)] border-t-[3px] border-t-[var(--brand-lime)] bg-[var(--surface)] shadow-sm"
              >
                <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <PropertyLogo className="h-8 w-[4.75rem]" />
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--brand-petrol)]">
                        {eyebrow}
                      </div>
                      <div className="truncate text-sm font-semibold text-[var(--foreground)]">
                        {title}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={t.nav.closeMenu}
                    onClick={close}
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto p-2">
                  {items.map(({ href, label, icon: Icon, count, active }) => (
                    <Link
                      key={href}
                      href={href}
                      onClick={close}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-11 items-center gap-3 rounded-md px-3 py-2.5 text-[15px] transition-colors",
                        active
                          ? "bg-[var(--accent-soft)] font-medium text-[var(--accent)]"
                          : "text-[var(--foreground)] hover:bg-[var(--surface-muted)]",
                      )}
                    >
                      {Icon ? (
                        <Icon
                          className={cn(
                            "h-[18px] w-[18px] shrink-0",
                            active ? "stroke-[2.25]" : "text-[var(--muted)]",
                          )}
                        />
                      ) : null}
                      <span className="min-w-0 flex-1 truncate">{label}</span>
                      {count ? (
                        <span
                          className="rounded-md bg-[var(--accent)] px-1.5 text-[11px] font-medium text-white"
                          aria-label={locale === "it" ? `${count} non letti` : `${count} unread`}
                        >
                          {count}
                        </span>
                      ) : null}
                    </Link>
                  ))}
                </nav>
                {footer ? (
                  <div className="border-t border-[var(--border)] p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] text-[11px] text-[var(--muted)]">
                    {footer}
                  </div>
                ) : null}
              </aside>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
