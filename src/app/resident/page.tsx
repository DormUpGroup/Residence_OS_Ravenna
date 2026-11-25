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
    <div className="space-y-5">
      <section className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)]">
        <div className="relative h-[168px] bg-[var(--surface-muted)]">
          <PropertyPhoto
            id="property-hero"
            locale={locale}
            sizes="(max-width: 768px) 100vw, 512px"
            preload
            className="object-[center_40%]"
          />
          <div className="absolute inset-x-0 bottom-0 bg-[var(--brand-charcoal)] px-4 py-2.5 text-white">
            <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-white/75">
              {property.shortName}
            </p>
            <h1 className="text-lg font-semibold tracking-tight">
              {t.resident.welcome}, {resident.firstName}
            </h1>
            <p className="text-xs text-white/80">
              {apartment?.code} · {room?.code}
              {room?.type === "twin" && bed ? ` · ${bed.code}` : ""}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-px border-t border-[var(--border)] bg-[var(--border)]">
          <div className="bg-[var(--surface)] p-3">
            <div className="text-[11px] text-[var(--muted)]">{t.resident.contractEnds}</div>
            <div className="mt-0.5 text-sm font-semibold">
              {contract
                ? format(parseISO(contract.endDate), "d MMM yyyy", { locale: dateLocale })
                : "—"}
            </div>
          </div>
          <div className="bg-[var(--surface)] p-3">
            <div className="text-[11px] text-[var(--muted)]">{t.resident.nextRent}</div>
            <div className="mt-0.5 text-sm font-semibold tabular-nums">
              {nextRent ? formatEuro(nextRent.amount, locale) : t.resident.none}
            </div>
          </div>
        </div>
      </section>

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
        <Card>
          <CardHeader>
            <CardDescription>{t.resident.latestAnnouncement}</CardDescription>
            <CardTitle className="text-base">
              {announcement?.title ?? t.resident.emptyAnnouncements}
            </CardTitle>
          </CardHeader>
          {announcement ? (
            <CardContent className="space-y-2">
              <p className="line-clamp-3 text-sm text-[var(--muted)]">{announcement.body}</p>
              <Button asChild variant="outline" size="sm">
                <Link href="/resident/announcements">{t.nav.announcements}</Link>
              </Button>
            </CardContent>
          ) : null}
        </Card>

        <Card>
          <CardHeader>
            <CardDescription>{t.resident.activeRequest}</CardDescription>
            <CardTitle className="text-base">
              {activeMaintenance?.title ?? t.resident.noActiveRequest}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {activeMaintenance ? (
              <>
                <Badge>{t.maintenanceStatus[activeMaintenance.status]}</Badge>
                <Button asChild variant="outline" size="sm">
                  <Link href="/resident/requests">{t.nav.requests}</Link>
                </Button>
              </>
            ) : (
              <Button asChild size="sm">
                <Link href="/resident/requests">{t.resident.reportProblem}</Link>
              </Button>
            )}
          </CardContent>
        </Card>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold">{t.resident.quickActions}</h2>
        <div className="grid gap-2">
          <QuickAction href="/resident/requests" icon={Wrench} label={t.resident.reportProblem} />
          <QuickAction href="/resident/messages?tab=assistant" icon={Headphones} label={t.resident.askAssistant} />
          <QuickAction href="/resident/payments" icon={Banknote} label={t.resident.viewPayments} />
          <QuickAction href="/resident/documents" icon={FileText} label={t.resident.viewDocuments} />
          <QuickAction href="/resident/renewal" icon={CalendarRange} label={t.resident.extendStay} />
          <QuickAction href="/resident/messages" icon={MessageCircle} label={t.resident.contactReception} />
        </div>
      </section>

      <div className="flex flex-wrap gap-2">
        <Button asChild variant="secondary" size="sm">
          <Link href="/resident/accommodation">{t.resident.myAccommodation}</Link>
        </Button>
        <Button asChild variant="secondary" size="sm">
          <Link href="/resident/guide">{t.nav.guide}</Link>
        </Button>
      </div>

      {outstanding.length > 0 ? (
        <p className="text-xs text-[var(--muted)]">
          {t.resident.outstandingBalance}:{" "}
          <span className="font-medium text-[var(--foreground)]">
            {formatEuro(ctx.outstandingBalance, locale)}
          </span>
        </p>
      ) : null}
    </div>
  );
}
