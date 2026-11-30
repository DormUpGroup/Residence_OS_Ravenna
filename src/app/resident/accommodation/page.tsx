"use client";

import Link from "next/link";
import { format, parseISO } from "date-fns";
import { enUS, it } from "date-fns/locale";
import { ArrowLeft, MapPin } from "lucide-react";
import { OfferVisual } from "@/components/applicant/offer-visual";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getActiveResidentContext } from "@/lib/resident-context";
import { formatEuro } from "@/lib/utils";
import { useResidenceStore } from "@/store/use-residence-store";
import { roomTypeLabel, statusLabel } from "@/lib/i18n/enum-labels";

export default function AccommodationPage() {
  const locale = useResidenceStore((s) => s.locale);
  const property = useResidenceStore((s) => s.property);
  const ctx = useResidenceStore(getActiveResidentContext);
  const t = getDictionary(locale);
  const dateLocale = locale === "it" ? it : enUS;
  if (!ctx?.resident) return null;
  const { apartment, room, bed, contract } = ctx;

  return (
    <div className="space-y-4">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/resident"><ArrowLeft className="h-4 w-4" />{t.common.back}</Link>
      </Button>
      <section className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight">{t.resident.myAccommodation}</h1>
        <p className="text-sm text-[var(--muted)]">{apartment?.label} · {room?.code}</p>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start">
        <div className="space-y-4">
          {room && apartment ? (
            <OfferVisual
              apartmentCode={apartment.code}
              roomCode={room.code}
              roomType={room.type}
              locale={locale}
            />
          ) : null}

      <Card><CardHeader><CardTitle>{t.resident.checkInInfo}</CardTitle></CardHeader><CardContent className="text-sm text-[var(--muted)]">{t.resident.checkInBody}</CardContent></Card>
      <Card>
        <CardHeader><CardTitle>{t.resident.badgeInstructions}</CardTitle></CardHeader>
        <CardContent className="space-y-2 text-sm text-[var(--muted)]">
          <p>{t.resident.badgeBody}</p>
          <p className="rounded-md bg-[var(--warning-soft)] px-3 py-2 text-[var(--warning)]">{t.resident.noRemoteUnlock}</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>{t.resident.houseRules}</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm text-[var(--muted)]">
          <p>{t.resident.houseRulesBody}</p>
          <Button asChild variant="outline" size="sm"><Link href="/resident/documents">{t.nav.documents}</Link></Button>
        </CardContent>
      </Card>
        </div>
        <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>{t.resident.apartment}</CardTitle>
          <CardDescription>{apartment?.code} · {locale === "it" ? "Piano" : "Floor"} {apartment?.floor}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex justify-between gap-3"><span className="text-[var(--muted)]">{t.resident.room}</span><span className="font-medium">{room?.code} · {room ? roomTypeLabel(locale, room.type) : ""}</span></div>
          {room?.type === "twin" ? <div className="flex justify-between gap-3"><span className="text-[var(--muted)]">{t.resident.bed}</span><span className="font-medium">{bed?.code}</span></div> : null}
          <p className="text-xs text-[var(--muted)]">{room?.type === "twin" ? t.resident.twinBedNote : t.resident.singleBedNote}</p>
          {contract ? (
            <>
              <div className="flex justify-between gap-3 border-t border-[var(--border)] pt-2"><span className="text-[var(--muted)]">{t.resident.contract}</span><Badge variant="outline">{statusLabel(locale, contract.status)}</Badge></div>
              <div className="flex justify-between gap-3"><span className="text-[var(--muted)]">{format(parseISO(contract.startDate), "d MMM yyyy", { locale: dateLocale })} → {format(parseISO(contract.endDate), "d MMM yyyy", { locale: dateLocale })}</span><span className="font-medium tabular-nums">{formatEuro(contract.monthlyRent, locale)}</span></div>
            </>
          ) : null}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>{t.resident.facilities}</CardTitle></CardHeader>
        <CardContent>
          <ul className="grid gap-2 text-sm">{t.resident.facilitiesList.map((item) => <li key={item} className="rounded-md border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2">{item}</li>)}</ul>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><MapPin className="h-4 w-4 text-[var(--accent)]" />{t.resident.address}</CardTitle></CardHeader>
        <CardContent className="text-sm">{property.address}, {property.city}<div className="mt-1 text-[var(--muted)]">{property.operator}</div></CardContent>
      </Card>
        </div>
      </div>
    </div>
  );
}
