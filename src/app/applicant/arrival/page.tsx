"use client";

import { format, parseISO } from "date-fns";
import { enUS, it } from "date-fns/locale";
import { PropertyPhoto } from "@/components/media/property-photo";
import { CheckCircle2, KeyRound, MapPin, Phone, Shield } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useActiveApplicant } from "@/hooks/use-active-applicant";
import { CHECK_IN_CHECKLIST } from "@/lib/types";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { localizeContent } from "@/lib/i18n/content";

export default function ApplicantArrivalPage() {
  const { locale, application, offer, property } = useActiveApplicant();
  const t = getDictionary(locale);
  const dateLocale = locale === "it" ? it : enUS;

  const unlocked =
    application &&
    ["confirmed", "checked_in", "contract_ready"].includes(application.status);

  if (!application || !unlocked) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{t.applicant.arrivalTitle}</CardTitle>
          <CardDescription>
            {locale === "it"
              ? "Le istruzioni di arrivo saranno disponibili dopo la conferma del contratto."
              : "Arrival instructions become available after contract confirmation."}
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const checkIn = offer?.startDate ?? application.preferredMoveIn;

  const checklist =
    locale === "it"
      ? [
          "Porta un documento d'identità",
          "Conferma orario di arrivo con la segreteria",
          "Prepara il riferimento del deposito",
          "Ritira badge e chiave in segreteria",
          "Compila il verbale di consegna stanza",
        ]
      : [
          "Bring an identity document",
          "Confirm arrival time with the secretariat",
          "Have your deposit reference ready",
          "Collect badge and key at the secretariat",
          "Complete the room handover report",
        ];

  return (
    <div className="space-y-4">
      <section className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight">
          {t.applicant.arrivalTitle}
        </h1>
        <p className="text-sm text-[var(--muted)]">
          {locale === "it"
            ? "Informazioni pratiche per il giorno del check-in."
            : "Practical information for your check-in day."}
        </p>
      </section>

      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[var(--accent)]" />
              {t.applicant.checkInDate}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="text-base font-semibold">
              {format(parseISO(checkIn), "EEEE d MMMM yyyy", { locale: dateLocale })}
            </div>
            <div className="text-[var(--muted)]">
              {property.address}, {property.city}
            </div>
            {offer ? (
              <div className="text-[var(--muted)]">
                {offer.apartment.code} · {offer.room.code} · {offer.bed.code}
              </div>
            ) : null}
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 gap-2">
          <div className="relative aspect-[4/3] overflow-hidden rounded-md bg-[var(--surface-muted)]">
            <PropertyPhoto id="wayfinding" locale={locale} sizes="(max-width: 768px) 50vw, 360px" />
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-md bg-[var(--surface-muted)]">
            <PropertyPhoto id="corridor" locale={locale} sizes="(max-width: 768px) 50vw, 360px" />
          </div>
        </div>
        <p className="text-[11px] text-[var(--muted)]">
          {locale === "it"
            ? "Segnaletica e corridoio della residenza, come riferimento visivo."
            : "Residence signage and corridor, as visual reference."}
        </p>

        <Card>
          <CardHeader>
            <CardTitle>{t.applicant.arrivalInstructions}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-[var(--muted)]">
            <p>
              {locale === "it"
                ? "Presentati in segreteria all'arrivo. Lo staff verifica i documenti, consegna badge e chiave, e ti accompagna all'appartamento assegnato."
                : "Go to the secretariat on arrival. Staff verifies documents, issues your badge and key, and escorts you to the assigned apartment."}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t.applicant.openingHours}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            {locale === "it"
              ? `${property.secretariat.days} · ${property.secretariat.hours}`
              : `Monday–Friday · ${property.secretariat.hours}`}
          </CardContent>
        </Card>
        </div>
        <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Shield className="h-4 w-4 text-[var(--accent)]" />
                {t.applicant.badgeInstructions}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-[var(--muted)]">
              {locale === "it"
                ? "Il badge elettronico viene attivato al check-in e consente l'accesso agli spazi comuni. In caso di smarrimento contatta subito la segreteria."
                : "Your electronic badge is activated at check-in and opens common areas. If lost, contact the secretariat immediately."}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <KeyRound className="h-4 w-4 text-[var(--accent)]" />
                {t.applicant.keyInstructions}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-[var(--muted)]">
              {locale === "it"
                ? "La chiave fisica dell'appartamento/camera viene consegnata insieme al verbale di consegna. Conservala con cura."
                : "The physical apartment/room key is handed over with the handover report. Keep it safe."}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>{t.applicant.arrivalChecklist}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {checklist.map((item) => (
              <div key={item} className="flex items-start gap-2 text-sm">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                <span>{item}</span>
              </div>
            ))}
            <div className="mt-3 border-t border-[var(--border)] pt-3 text-xs text-[var(--muted)]">
              {locale === "it" ? "Checklist operativa staff:" : "Staff operational checklist:"}{" "}
              {CHECK_IN_CHECKLIST.map((c) => localizeContent(locale, c.label)).join(" · ")}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-[var(--accent)]" />
              {t.applicant.contactInfo}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm text-[var(--muted)]">
            <div>{property.operator}</div>
            <div>{property.address}</div>
            <div>{property.email}</div>
            <div>{property.phone}</div>
          </CardContent>
        </Card>
        </div>
      </div>
    </div>
  );
}
