"use client";

import Link from "next/link";
import { format, parseISO } from "date-fns";
import { enUS, it } from "date-fns/locale";
import { PropertyPhoto } from "@/components/media/property-photo";
import { PageHeader } from "@/components/manage/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  apartmentOccupancy,
  draftDailyBriefing,
  selectOverviewMetrics,
} from "@/lib/selectors";
import { formatEuro } from "@/lib/utils";
import { useResidenceStore } from "@/store/use-residence-store";
import { localizeContent } from "@/lib/i18n/content";

export default function ManageOverviewPage() {
  const locale = useResidenceStore((s) => s.locale);
  const property = useResidenceStore((s) => s.property);
  const state = useResidenceStore();
  const metrics = selectOverviewMetrics(state);
  const aptOcc = apartmentOccupancy(state);
  const tasks = state.tasks.filter((t) => t.status !== "done").slice(0, 6);
  const briefing = draftDailyBriefing(state, locale);
  const dateLocale = locale === "it" ? it : enUS;

  const metricsGrid = [
    {
      label: locale === "it" ? "Occupazione" : "Occupancy",
      value: `${metrics.occupied}/${metrics.totalBeds}`,
      href: "/manage/occupancy",
      hint: `${metrics.occupancyRate}%`,
    },
    {
      label: locale === "it" ? "Posti disponibili" : "Available beds",
      value: String(metrics.available),
      href: "/manage/occupancy",
    },
    {
      label: locale === "it" ? "Candidature in corso" : "Pending applications",
      value: String(metrics.pendingApplications),
      href: "/manage/applications",
    },
    {
      label: locale === "it" ? "Messaggi non letti" : "Unanswered messages",
      value: String(metrics.unansweredMessages),
      href: "/manage/inbox",
    },
    {
      label: locale === "it" ? "Depositi in attesa" : "Pending deposits",
      value: String(metrics.pendingDeposits),
      href: "/manage/payments",
    },
    {
      label: locale === "it" ? "Arrivi imminenti" : "Upcoming arrivals",
      value: String(metrics.upcomingArrivals),
      href: "/manage/occupancy",
    },
    {
      label: locale === "it" ? "Partenze imminenti" : "Upcoming departures",
      value: String(metrics.upcomingDepartures),
      href: "/manage/residents",
    },
    {
      label: locale === "it" ? "Contratti in scadenza" : "Expiring contracts",
      value: String(metrics.expiringContracts),
      href: "/manage/contracts",
    },
    {
      label: locale === "it" ? "Manutenzioni aperte" : "Open maintenance",
      value: String(metrics.openMaintenance),
      href: "/manage/operations",
    },
    {
      label: locale === "it" ? "Affitto atteso / ricevuto" : "Rent expected / received",
      value: `${formatEuro(metrics.monthRentExpected, locale)} / ${formatEuro(metrics.monthRentReceived, locale)}`,
      href: "/manage/payments",
    },
  ];

  return (
    <>
      <PageHeader
        title={locale === "it" ? "Panoramica operativa" : "Operational overview"}
        description={
          locale === "it"
            ? "Metriche operative — Via Marconi"
            : "Operational metrics — Via Marconi"
        }
        crumbs={[
          { label: "Residence OS", href: "/" },
          { label: locale === "it" ? "Gestione" : "Manage" },
        ]}
      />

      <div className="space-y-4 p-4 md:p-6">
        <Card>
          <CardContent className="flex items-center gap-3 py-3">
            <div className="relative h-[88px] w-[140px] shrink-0 overflow-hidden rounded-md bg-[var(--surface-muted)]">
              <PropertyPhoto
                id="property-hero"
                locale={locale}
                sizes="140px"
                preload
                className="object-center"
              />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-medium uppercase tracking-wide text-[var(--muted)]">
                Residence OS
              </div>
              <div className="truncate text-sm font-semibold">{property.name}</div>
              <div className="text-xs text-[var(--muted)]">{property.city}</div>
              <div className="mt-1 text-[11px] tabular-nums text-[var(--muted)]">
                {property.apartments}{" "}
                {locale === "it" ? "appartamenti" : "apartments"} · {property.rooms}{" "}
                {locale === "it" ? "camere" : "rooms"} · {property.beds}{" "}
                {locale === "it" ? "posti" : "beds"}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-[var(--accent)]/30 bg-[var(--accent-soft)]/40">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <CardTitle>
                {locale === "it" ? "Briefing AI giornaliero" : "AI daily briefing"}
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="text-sm leading-relaxed text-[var(--foreground)]">
            {briefing}
          </CardContent>
        </Card>

        <section className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
          {metricsGrid.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 transition-colors hover:border-[var(--accent)]"
            >
              <div className="text-[11px] uppercase tracking-wide text-[var(--muted)]">
                {item.label}
              </div>
              <div className="mt-1 text-lg font-semibold tabular-nums">{item.value}</div>
              {item.hint ? (
                <div className="text-xs text-[var(--muted)]">{item.hint}</div>
              ) : null}
            </Link>
          ))}
        </section>

        <div className="grid gap-4 xl:grid-cols-3">
          <Card className="xl:col-span-1">
            <CardHeader>
              <CardTitle>
                {locale === "it" ? "Priorità giornaliere" : "Daily priorities"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {tasks.map((task) => (
                <Link
                  key={task.id}
                  href="/manage/operations"
                  className="flex items-start justify-between gap-2 rounded-md border border-[var(--border)] px-2.5 py-2 hover:bg-[var(--surface-muted)]"
                >
                  <div>
                    <div className="text-sm font-medium">{task.title}</div>
                    <div className="text-[11px] text-[var(--muted)]">
                      {task.assignee}
                      {task.dueDate ? ` · ${task.dueDate}` : ""}
                    </div>
                  </div>
                  <StatusBadge value={task.priority} />
                </Link>
              ))}
            </CardContent>
          </Card>

          <Card className="xl:col-span-1">
            <CardHeader>
              <CardTitle>
                {locale === "it" ? "Eventi imminenti" : "Upcoming events"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div>
                <div className="mb-1 text-xs font-medium uppercase text-[var(--muted)]">
                  {locale === "it" ? "Arrivi" : "Arrivals"}
                </div>
                {metrics.arrivalList.length === 0 ? (
                  <p className="text-[var(--muted)]">—</p>
                ) : (
                  metrics.arrivalList.slice(0, 4).map((r) => (
                    <div key={r.id} className="flex justify-between py-1">
                      <span className="font-mono text-xs">{r.bedId.replace("bed-", "")}</span>
                      <span className="text-[var(--muted)]">
                        {format(parseISO(r.startDate), "d MMM", { locale: dateLocale })}
                      </span>
                    </div>
                  ))
                )}
              </div>
              <div>
                <div className="mb-1 text-xs font-medium uppercase text-[var(--muted)]">
                  {locale === "it" ? "Partenze" : "Departures"}
                </div>
                {metrics.departureList.slice(0, 4).map((r) => (
                  <div key={r.id} className="flex justify-between py-1">
                    <span>
                      {r.firstName} {r.lastName}
                    </span>
                    <span className="text-[var(--muted)]">
                      {format(parseISO(r.moveOut), "d MMM", { locale: dateLocale })}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="xl:col-span-1">
            <CardHeader>
              <CardTitle>
                {locale === "it" ? "Attività recente" : "Recent activity"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {state.activityLog.slice(0, 8).map((event) => (
                <div key={event.id} className="border-b border-[var(--border)] pb-2 last:border-0">
                  <div className="text-sm font-medium">{localizeContent(locale, event.label)}</div>
                  <div className="text-[11px] text-[var(--muted)]">
                    {localizeContent(locale, event.actor)}
                    {event.detail ? ` · ${localizeContent(locale, event.detail)}` : ""}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>
              {locale === "it" ? "Occupazione appartamenti" : "Apartment occupancy"}
            </CardTitle>
            <Link href="/manage/occupancy" className="text-xs text-[var(--accent)]">
              {locale === "it" ? "Apri timeline" : "Open timeline"}
            </Link>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 xl:grid-cols-9">
              {aptOcc.map(({ apartment, occupied, total }) => (
                <Link
                  key={apartment.id}
                  href="/manage/occupancy"
                  className="flex aspect-square flex-col justify-between rounded-md border border-[var(--border)] p-3 hover:border-[var(--accent)]"
                >
                  <span className="text-sm font-semibold">{apartment.code}</span>
                  <span className="text-lg font-semibold leading-none tabular-nums text-[var(--foreground)]">
                    {occupied}
                    <span className="text-sm font-normal text-[var(--muted)]">/{total}</span>
                  </span>
                  <div className="flex items-center gap-1.5" aria-hidden>
                    {Array.from({ length: total }, (_, i) => (
                      <span
                        key={i}
                        className={`h-2 w-2 rounded-full ${
                          i < occupied
                            ? "bg-[var(--accent)]"
                            : "bg-[var(--border)]"
                        }`}
                      />
                    ))}
                  </div>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
