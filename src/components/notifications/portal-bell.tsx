"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import { enUS, it } from "date-fns/locale";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useResidenceStore } from "@/store/use-residence-store";

/** Notifications of one portal user (applicant or resident); notices without a recipient are shared. */
export function PortalBell({ role }: { role: "applicant" | "resident" }) {
  const locale = useResidenceStore((s) => s.locale);
  const notifications = useResidenceStore((s) => s.notifications);
  const activeId = useResidenceStore((s) =>
    role === "applicant" ? s.activeApplicantId : s.activeResidentId,
  );
  const markRead = useResidenceStore((s) => s.markNotificationRead);
  const [open, setOpen] = useState(false);

  const mine = useMemo(
    () =>
      notifications
        .filter((n) => n.role === role && (!n.recipientId || n.recipientId === activeId))
        .slice(0, 12),
    [notifications, role, activeId],
  );
  const unread = mine.filter((n) => !n.read).length;
  const dateLocale = locale === "it" ? it : enUS;

  return (
    <div className="relative">
      <Button
        size="icon"
        variant="ghost"
        aria-label={locale === "it" ? "Notifiche" : "Notifications"}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <Bell className="h-4 w-4" />
        {unread > 0 ? (
          <span className="absolute right-0.5 top-0.5 min-w-4 rounded-full bg-[var(--accent)] px-1 text-[10px] font-medium leading-4 text-white">
            {unread}
          </span>
        ) : null}
      </Button>
      {open ? (
        <div className="absolute right-0 z-40 mt-1 w-[min(92vw,22rem)] rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2 shadow-lg">
          <div className="flex items-center justify-between px-2 py-1">
            <span className="text-sm font-semibold">
              {locale === "it" ? "Notifiche" : "Notifications"}
            </span>
            {unread > 0 ? (
              <button
                type="button"
                className="text-xs text-[var(--accent)]"
                onClick={() => mine.forEach((n) => !n.read && markRead(n.id))}
              >
                {locale === "it" ? "Segna tutte come lette" : "Mark all read"}
              </button>
            ) : null}
          </div>
          {mine.length === 0 ? (
            <p className="px-2 py-3 text-sm text-[var(--muted)]">
              {locale === "it" ? "Nessuna notifica." : "No notifications."}
            </p>
          ) : (
            <ul className="max-h-80 space-y-1 overflow-y-auto">
              {mine.map((n) => {
                const body = (
                  <>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-medium">{n.title}</span>
                      <span className="shrink-0 text-[10px] tabular-nums text-[var(--muted)]">
                        {format(parseISO(n.createdAt), "d MMM, HH:mm", { locale: dateLocale })}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[var(--muted)]">{n.body}</p>
                  </>
                );
                const cls = cn(
                  "block rounded-md px-2 py-2 text-left",
                  n.read ? "hover:bg-[var(--surface-muted)]" : "bg-amber-100 hover:bg-amber-200",
                );
                return (
                  <li key={n.id}>
                    {n.href ? (
                      <Link
                        href={n.href}
                        className={cls}
                        onClick={() => {
                          markRead(n.id);
                          setOpen(false);
                        }}
                      >
                        {body}
                      </Link>
                    ) : (
                      <button type="button" className={cn(cls, "w-full")} onClick={() => markRead(n.id)}>
                        {body}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
