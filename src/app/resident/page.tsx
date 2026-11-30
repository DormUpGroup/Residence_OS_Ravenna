"use client";

import Link from "next/link";
import { format, parseISO } from "date-fns";
import { enUS, it } from "date-fns/locale";
import {
  Banknote,
  CalendarRange,
  FileText,
  Headphones,
  MessageCircle,
  Wrench,
} from "lucide-react";
import { PropertyPhoto } from "@/components/media/property-photo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { QuickAction } from "@/components/resident/quick-action";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getRoomPreview } from "@/lib/property-media";
import { getActiveResidentContext } from "@/lib/resident-context";
import { formatEuro } from "@/lib/utils";
import { useResidenceStore } from "@/store/use-residence-store";

export default function ResidentHomePage() {
  const locale = useResidenceStore((s) => s.locale);
  const property = useResidenceStore((s) => s.property);
  const ctx = useResidenceStore(getActiveResidentContext);
  const t = getDictionary(locale);
  const dateLocale = locale === "it" ? it : enUS;

  if (!ctx?.resident) {
    return <p className="text-sm text-[var(--muted)]">{t.common.loading}</p>;
  }

  const {
    resident,
    apartment,
    room,
    bed,
    contract,
    nextRent,
    outstanding,
    activeMaintenance,
    announcements,
  } = ctx;
  const announcement = announcements[0];
  const roomPreview = getRoomPreview(room?.type ?? "single");

  const actions: string[] = [];
  if (nextRent) {
    actions.push(
      `${t.resident.nextRent}: ${formatEuro(nextRent.amount, locale)} · ${format(parseISO(nextRent.dueDate), "d MMM", { locale: dateLocale })}`,
    );
  }
  if (activeMaintenance) {
    actions.push(`${t.resident.activeRequest}: ${activeMaintenance.title}`);
  }
  if (ctx.conversations.some((c) => c.unreadCount > 0)) {
    actions.push(
      locale === "it"
        ? "Messaggi non letti dalla segreteria"
        : "Unread secretariat messages",
    );
  }

  return (
    <div className="space-y-5 md:space-y-6">
      <section className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)] md:grid md:grid-cols-[minmax(0,1.5fr)_minmax(220px,0.85fr)]">
        <div className="relative h-[168px] bg-[var(--surface-muted)] md:h-full md:min-h-[240px]">
          <PropertyPhoto
            id={roomPreview.id}
            locale={locale}
            sizes="(max-width: 768px) 100vw, 720px"
            preload
            className="object-center"
          />
          <div className="absolute inset-x-0 bottom-0 bg-[var(--brand-charcoal)] px-4 py-2.5 text-white md:px-5 md:py-3">
            <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-white/75">
              {property.shortName}
            </p>
            <h1 className="text-lg font-semibold tracking-tight md:text-xl">
              {t.resident.welcome}, {resident.firstName}
            </h1>
            <p className="text-xs text-white/80 md:text-sm">
              {apartment?.code} · {room?.code}
              {room?.type === "twin" && bed ? ` · ${bed.code}` : ""}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-px border-t border-[var(--border)] bg-[var(--border)] md:grid-cols-1 md:border-l md:border-t-0">
          <div className="bg-[var(--surface)] p-3 md:flex md:flex-1 md:flex-col md:justify-center md:p-5">
            <div className="text-[11px] text-[var(--muted)]">{t.resident.contractEnds}</div>
            <div className="mt-0.5 text-sm font-semibold md:text-base">
              {contract
                ? format(parseISO(contract.endDate), "d MMM yyyy", { locale: dateLocale })
                : "—"}
            </div>
          </div>
          <div className="bg-[var(--surface)] p-3 md:flex md:flex-1 md:flex-col md:justify-center md:p-5">
            <div className="text-[11px] text-[var(--muted)]">{t.resident.nextRent}</div>
            <div className="mt-0.5 text-sm font-semibold tabular-nums md:text-base">
              {nextRent ? formatEuro(nextRent.amount, locale) : t.resident.none}
            </div>
          </div>
          {outstanding.length > 0 ? (
            <div className="col-span-2 bg-[var(--surface)] p-3 md:col-span-1 md:flex md:flex-1 md:flex-col md:justify-center md:p-5">
              <div className="text-[11px] text-[var(--muted)]">{t.resident.outstandingBalance}</div>
              <div className="mt-0.5 text-sm font-semibold tabular-nums md:text-base">
                {formatEuro(ctx.outstandingBalance, locale)}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      <div className="grid gap-5 md:grid-cols-[minmax(0,1.2fr)_minmax(260px,0.8fr)] md:items-start md:gap-6">
        <div className="space-y-5 md:space-y-6">
          <section className="space-y-2">
            <h2 className="text-sm font-semibold">{t.resident.outstandingActions}</h2>
            {actions.length === 0 ? (
              <Card>
                <CardContent className="py-3 text-sm text-[var(--muted)]">
                  {locale === "it" ? "Tutto in ordine per ora." : "All clear for now."}
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-2">
                {actions.map((item) => (
                  <div
                    key={item}
                    className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-sm"
                  >
                    {item}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="grid gap-2 sm:grid-cols-2">
            <Card className="flex flex-col">
              <CardHeader className="pb-2">
                <CardDescription>{t.resident.latestAnnouncement}</CardDescription>
                <CardTitle className="text-base">
                  {announcement?.title ?? t.resident.emptyAnnouncements}
                </CardTitle>
              </CardHeader>
              {announcement ? (
                <CardContent className="mt-auto flex flex-col gap-3 pt-0">
                  <p className="line-clamp-2 text-sm text-[var(--muted)]">{announcement.body}</p>
                  <Button asChild variant="outline" size="sm" className="self-start">
                    <Link href="/resident/announcements">{t.nav.announcements}</Link>
                  </Button>
                </CardContent>
              ) : null}
            </Card>

            <Card className="flex flex-col">
              <CardHeader className="pb-2">
                <CardDescription>{t.resident.activeRequest}</CardDescription>
                <CardTitle className="text-base">
                  {activeMaintenance?.title ?? t.resident.noActiveRequest}
                </CardTitle>
              </CardHeader>
              <CardContent className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-0">
                {activeMaintenance ? (
                  <>
                    <Badge>{t.maintenanceStatus[activeMaintenance.status]}</Badge>
                    <Button asChild variant="outline" size="sm">
                      <Link href="/resident/requests">{t.nav.requests}</Link>
                    </Button>
                  </>
                ) : (
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="border-2 !border-[var(--accent)] bg-transparent !text-[var(--accent)] hover:bg-[var(--accent-soft)]"
                  >
                    <Link href="/resident/requests">{t.resident.reportProblem}</Link>
                  </Button>
                )}
              </CardContent>
            </Card>
          </section>
        </div>

        <section className="space-y-2">
          <h2 className="text-sm font-semibold">{t.resident.quickActions}</h2>
          <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-1">
            <QuickAction href="/resident/requests" icon={Wrench} label={t.resident.reportProblem} />
            <QuickAction href="/resident/messages?tab=assistant" icon={Headphones} label={t.resident.askAssistant} />
            <QuickAction href="/resident/payments" icon={Banknote} label={t.resident.viewPayments} />
            <QuickAction href="/resident/documents" icon={FileText} label={t.resident.viewDocuments} />
            <QuickAction href="/resident/renewal" icon={CalendarRange} label={t.resident.extendStay} />
            <QuickAction href="/resident/messages" icon={MessageCircle} label={t.resident.contactReception} />
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <Button asChild variant="secondary" size="sm">
              <Link href="/resident/accommodation">{t.resident.myAccommodation}</Link>
            </Button>
            <Button asChild variant="secondary" size="sm">
              <Link href="/resident/guide">{t.nav.guide}</Link>
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
