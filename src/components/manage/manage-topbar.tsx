"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Search } from "lucide-react";
import { MobileNav } from "@/components/layout/mobile-nav";
import { manageNav, useManageNavCounts } from "@/components/manage/manage-sidebar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { secretariatDaysLabel } from "@/lib/property-labels";
import { useResidenceStore } from "@/store/use-residence-store";

export function ManageTopbar() {
  const locale = useResidenceStore((s) => s.locale);
  const setLocale = useResidenceStore((s) => s.setLocale);
  const property = useResidenceStore((s) => s.property);
  const notifications = useResidenceStore((s) => s.notifications);
  const residents = useResidenceStore((s) => s.residents);
  const applicants = useResidenceStore((s) => s.applicants);
  const applications = useResidenceStore((s) => s.applications);
  const markNotificationRead = useResidenceStore((s) => s.markNotificationRead);
  const activeStaff = useResidenceStore((s) => s.activeStaff);
  const setActiveStaff = useResidenceStore((s) => s.setActiveStaff);
  const markAllNotificationsRead = useResidenceStore((s) => s.markAllNotificationsRead);

  const pathname = usePathname();
  const navCounts = useManageNavCounts();
  const mobileItems = manageNav.map(({ href, labelIt, labelEn, icon }) => ({
    href,
    label: locale === "it" ? labelIt : labelEn,
    icon,
    count: navCounts[href] ?? 0,
    active: href === "/manage" ? pathname === "/manage" : pathname.startsWith(href),
  }));

  const [query, setQuery] = useState("");
  const [openNotifs, setOpenNotifs] = useState(false);
  const [openSearch, setOpenSearch] = useState(false);

  const managerNotifs = notifications.filter(
    (n) => n.role === "manager" || n.role === "all",
  );
  const unread = managerNotifs.filter((n) => !n.read).length;

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    const people = [
      ...residents.map((r) => ({
        id: r.id,
        label: `${r.firstName} ${r.lastName}`,
        href: `/manage/residents?id=${r.id}`,
        kind: locale === "it" ? "Residente" : "Resident",
      })),
      // A person who already lives here is listed once, as a resident.
      ...applicants
        .filter(
          (a) =>
            !residents.some(
              (r) => r.applicantId === a.id || r.email.toLowerCase() === a.email.toLowerCase(),
            ),
        )
        .map((a) => ({
        id: a.id,
        label: `${a.firstName} ${a.lastName}`,
        href: `/manage/applications`,
        kind: locale === "it" ? "Candidato" : "Applicant",
      })),
      ...applications.map((a) => ({
        id: a.id,
        label: a.id,
        href: `/manage/applications?id=${a.id}`,
        kind: locale === "it" ? "Candidatura" : "Application",
      })),
    ];
    return people.filter((p) => p.label.toLowerCase().includes(q)).slice(0, 8);
  }, [query, residents, applicants, applications, locale]);

  return (
    <div className="flex h-12 items-center gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-1.5 md:px-4">
      <MobileNav
        items={mobileItems}
        eyebrow="Residence OS"
        title={property.shortName}
        footer={
          <>
            {property.operator}
            <br />
            {secretariatDaysLabel(locale)} · {property.secretariat.hours}
          </>
        }
      />
      <div className="relative hidden min-w-0 flex-1 md:block">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]" />
        <Input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpenSearch(true);
          }}
          onFocus={() => setOpenSearch(true)}
          onBlur={() => setTimeout(() => setOpenSearch(false), 150)}
          placeholder={
            locale === "it"
              ? "Cerca residenti, candidati, candidature…"
              : "Search residents, applicants, applications…"
          }
          className="h-8 pl-8"
        />
        {openSearch && results.length > 0 ? (
          <div className="absolute left-0 right-0 top-9 z-30 rounded-md border border-[var(--border)] bg-[var(--surface)] shadow-sm">
            {results.map((r) => (
              <Link
                key={`${r.kind}-${r.id}`}
                href={r.href}
                className="flex items-center justify-between px-3 py-2 text-sm hover:bg-[var(--surface-muted)]"
              >
                <span>{r.label}</span>
                <span className="text-xs text-[var(--muted)]">{r.kind}</span>
              </Link>
            ))}
          </div>
        ) : null}
      </div>

      <select
        className="hidden h-8 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 text-xs md:block"
        value={property.id}
        aria-label="Property"
        onChange={() => undefined}
      >
        <option value={property.id}>{property.shortName}</option>
      </select>

      <div className="ml-auto flex items-center gap-1">
        <Button
          size="sm"
          variant={locale === "it" ? "secondary" : "ghost"}
          onClick={() => setLocale("it")}
        >
          IT
        </Button>
        <Button
          size="sm"
          variant={locale === "en" ? "secondary" : "ghost"}
          onClick={() => setLocale("en")}
        >
          EN
        </Button>

        <div className="relative">
          <Button
            size="icon"
            variant="ghost"
            onClick={() => setOpenNotifs((v) => !v)}
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
            {unread > 0 ? (
              <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
            ) : null}
          </Button>
          {openNotifs ? (
            <div className="absolute right-0 top-10 z-30 w-80 rounded-md border border-[var(--border)] bg-[var(--surface)] shadow-sm">
              <div className="flex items-center justify-between border-b border-[var(--border)] px-3 py-2">
                <span className="text-xs font-medium">
                  {locale === "it" ? "Notifiche" : "Notifications"}
                </span>
                <button
                  type="button"
                  className="text-[11px] text-[var(--accent)]"
                  onClick={() => markAllNotificationsRead()}
                >
                  {locale === "it" ? "Segna tutte" : "Mark all"}
                </button>
              </div>
              <div className="max-h-72 overflow-y-auto">
                {managerNotifs.length === 0 ? (
                  <p className="px-3 py-4 text-xs text-[var(--muted)]">
                    {locale === "it" ? "Nessuna notifica" : "No notifications"}
                  </p>
                ) : (
                  managerNotifs.map((n) => (
                    <Link
                      key={n.id}
                      href={n.href ?? "/manage"}
                      onClick={() => {
                        markNotificationRead(n.id);
                        setOpenNotifs(false);
                      }}
                      className="block border-b border-[var(--border)] px-3 py-2 hover:bg-[var(--surface-muted)]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium">{n.title}</span>
                        {!n.read ? (
                          <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
                        ) : null}
                      </div>
                      <p className="text-xs text-[var(--muted)]">{n.body}</p>
                    </Link>
                  ))
                )}
              </div>
            </div>
          ) : null}
        </div>

        <div className="ml-1 flex items-center gap-2 rounded-md border border-[var(--border)] px-2 py-1">
          <Avatar className="h-6 w-6">
            <AvatarFallback>{activeStaff.slice(0, 1)}</AvatarFallback>
          </Avatar>
          <div className="hidden text-left sm:block">
            <div
              role="group"
              aria-label={locale === "it" ? "Operatore attivo" : "Active staff member"}
              className="flex items-center gap-1 text-xs leading-none"
            >
              {(["Marianna", "Alberto"] as const).map((name) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={activeStaff === name}
                  onClick={() => setActiveStaff(name)}
                  className={
                    activeStaff === name
                      ? "rounded px-1 font-semibold text-[var(--foreground)]"
                      : "rounded px-1 text-[var(--muted)] hover:text-[var(--foreground)]"
                  }
                >
                  {name}
                </button>
              ))}
            </div>
            <div className="text-[10px] text-[var(--muted)]">Staff</div>
          </div>
        </div>
      </div>
    </div>
  );
}
