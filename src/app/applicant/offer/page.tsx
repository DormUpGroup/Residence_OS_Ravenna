"use client";

import { format, parseISO } from "date-fns";
import { enUS, it } from "date-fns/locale";
import { toast } from "sonner";
import { OfferVisual } from "@/components/applicant/offer-visual";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useActiveApplicant } from "@/hooks/use-active-applicant";
import { getApartmentMates, includedServices, offerConditions } from "@/lib/applicant";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { applicationStatusLabel, getBedContext } from "@/lib/selectors";
import { formatEuro } from "@/lib/utils";
import { useResidenceStore } from "@/store/use-residence-store";

export default function ApplicantOfferPage() {
  const { locale, application, offer } = useActiveApplicant();
  const acceptOffer = useResidenceStore((s) => s.acceptOffer);
  const declineOffer = useResidenceStore((s) => s.declineOffer);
  const respondBedChange = useResidenceStore((s) => s.respondBedChange);
  const bedChangeRequests = useResidenceStore((s) => s.bedChangeRequests);
  const storeState = useResidenceStore();
  const bedChange = bedChangeRequests.find(
    (r) => r.applicationId === application?.id && r.status === "pending",
  );
  const proposedBed = bedChange ? getBedContext(storeState, bedChange.toBedId) : null;
  const t = getDictionary(locale);
  const dateLocale = locale === "it" ? it : enUS;

  if (!application) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{t.applicant.offerTitle}</CardTitle>
          <CardDescription>{t.applicant.noApplication}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (!offer) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{t.applicant.offerTitle}</CardTitle>
          <CardDescription>{t.applicant.offerEmpty}</CardDescription>
        </CardHeader>
        <CardContent>
          <Badge>{applicationStatusLabel(application.status, locale)}</Badge>
        </CardContent>
      </Card>
    );
  }

  const mates = getApartmentMates(storeState, offer, application.applicantId);
  const canRespond = application.status === "offer_sent";
  const accepted =
    application.status !== "offer_sent" &&
    application.status !== "withdrawn" &&
    application.status !== "rejected" &&
    Boolean(application.assignedBedId);

  function onAccept() {
    const ok = acceptOffer(application!.id);
    toast.success(
      ok
        ? locale === "it"
          ? "Offerta accettata"
          : "Offer accepted"
        : locale === "it"
          ? "Azione non disponibile"
          : "Action unavailable",
    );
  }

  function onDecline() {
    const ok = declineOffer(application!.id);
    toast.message(
      ok
        ? locale === "it"
          ? "Offerta rifiutata"
          : "Offer declined"
        : locale === "it"
          ? "Azione non disponibile"
          : "Action unavailable",
    );
  }

  return (
    <div className="space-y-4">
      <section className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight">{t.applicant.offerTitle}</h1>
        <p className="text-sm text-[var(--muted)]">
          {applicationStatusLabel(application.status, locale)}
        </p>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start">
        <div className="space-y-4">
        <OfferVisual
          apartmentCode={offer.apartment.code}
          roomCode={offer.room.code}
          roomType={offer.room.type}
          locale={locale}
        />

        {bedChange && proposedBed ? (
          <Card className="border-[var(--accent)]">
            <CardHeader>
              <CardTitle>{locale === "it" ? "Proposta di cambio letto" : "Bed change proposal"}</CardTitle>
              <CardDescription>
                {locale === "it"
                  ? "La struttura ti propone un altro letto. Il tuo resta invariato finché non accetti."
                  : "The residence suggests another bed. Yours stays as it is until you accept."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="font-medium">
                {proposedBed.apartment?.code} · {proposedBed.room?.code} · {proposedBed.bed.code}
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  className="min-h-11 flex-1"
                  onClick={() => {
                    const ok = respondBedChange(bedChange.id, true);
                    toast[ok ? "success" : "error"](
                      ok
                        ? locale === "it" ? "Letto cambiato" : "Bed changed"
                        : locale === "it" ? "Letto non più disponibile" : "Bed no longer available",
                    );
                  }}
                >
                  {locale === "it" ? "Accetta" : "Accept"}
                </Button>
                <Button
                  className="min-h-11 flex-1"
                  variant="outline"
                  onClick={() => {
                    respondBedChange(bedChange.id, false);
                    toast.message(locale === "it" ? "Proposta rifiutata" : "Proposal declined");
                  }}
                >
                  {locale === "it" ? "Rifiuta" : "Decline"}
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : null}

        {canRespond ? (
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button className="min-h-11 flex-1" size="lg" onClick={onAccept}>
              {t.applicant.acceptOffer}
            </Button>
            <Button
              className="min-h-11 flex-1"
              size="lg"
              variant="outline"
              onClick={onDecline}
            >
              {t.applicant.declineOffer}
            </Button>
          </div>
        ) : (
          <Card>
            <CardContent className="py-4 text-sm">
              {accepted ? t.applicant.offerAccepted : t.applicant.offerDeclined}
            </CardContent>
          </Card>
        )}
        </div>
        <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>
              {offer.apartment.label} · {offer.bed.code}
            </CardTitle>
            <CardDescription>
              {t.applicant.apartment} {offer.apartment.code} · {t.applicant.room}{" "}
              {offer.room.code} · {t.applicant.bed} {offer.bed.code}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-[var(--muted)]">{t.applicant.monthlyRent}</span>
              <span className="font-semibold">{formatEuro(offer.monthlyRent, locale)}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-[var(--muted)]">{t.applicant.deposit}</span>
              <span className="font-semibold">{formatEuro(offer.deposit, locale)}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-[var(--muted)]">{t.applicant.rentalPeriod}</span>
              <span className="text-right font-medium">
                {format(parseISO(offer.startDate), "d MMM yyyy", { locale: dateLocale })}{" "}
                →{" "}
                {format(parseISO(offer.endDate), "d MMM yyyy", { locale: dateLocale })}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              {locale === "it" ? "Chi vive nell'appartamento" : "Who lives in the apartment"}
            </CardTitle>
            <CardDescription>
              {mates.every((m) => m.kind === "free")
                ? locale === "it"
                  ? "Per ora saresti l'unico inquilino durante il tuo soggiorno."
                  : "For now you would be the only tenant during your stay."
                : locale === "it"
                  ? "Coinquilini durante il tuo periodo di soggiorno."
                  : "Flatmates during your stay."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {mates.map((m) => (
                <li key={m.bedCode} className="flex items-start justify-between gap-3">
                  <span className="text-[var(--muted)]">{m.bedCode}</span>
                  <span className="text-right">
                    {m.kind === "resident" ? (
                      <>
                        <span className="font-medium">{m.name}</span>
                        <span className="block text-xs text-[var(--muted)]">
                          {m.detail ? `${m.detail} · ` : ""}
                          {locale === "it" ? "fino a" : "until"}{" "}
                          {format(parseISO(m.until!), "MMM yyyy", { locale: dateLocale })}
                        </span>
                      </>
                    ) : m.kind === "reserved" ? (
                      <span className="text-[var(--muted)]">
                        {locale === "it" ? "Riservato a un altro candidato" : "Reserved for another applicant"}
                      </span>
                    ) : (
                      <span className="text-[var(--muted)]">
                        {locale === "it" ? "Libero" : "Free"}
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t.applicant.includedServices}</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-[var(--foreground)]">
              {includedServices(locale).map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="text-[var(--accent)]">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t.applicant.offerConditions}</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-[var(--muted)]">
              {offerConditions(locale).map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
        </div>
      </div>
    </div>
  );
}
