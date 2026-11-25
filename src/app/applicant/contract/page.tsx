"use client";

import { format, parseISO } from "date-fns";
import { enUS, it } from "date-fns/locale";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useActiveApplicant } from "@/hooks/use-active-applicant";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { formatEuro } from "@/lib/utils";
import { useResidenceStore } from "@/store/use-residence-store";

export default function ApplicantContractPage() {
  const { locale, applicant, application, offer, contract, property } =
    useActiveApplicant();
  const acknowledgeContract = useResidenceStore((s) => s.acknowledgeContract);
  const t = getDictionary(locale);
  const dateLocale = locale === "it" ? it : enUS;

  const ready =
    application &&
    (application.status === "contract_ready" ||
      application.status === "confirmed" ||
      application.status === "checked_in");

  const start = contract?.startDate ?? offer?.startDate ?? application?.preferredMoveIn;
  const end = contract?.endDate ?? offer?.endDate ?? application?.preferredMoveOut;
  const rent = contract?.monthlyRent ?? offer?.monthlyRent;
  const deposit = contract?.deposit ?? offer?.deposit;

  function onAck() {
    if (!application) return;
    const ok = acknowledgeContract(application.id);
    toast.success(
      ok
        ? t.applicant.contractAckDone
        : locale === "it"
          ? "Contratto non ancora disponibile"
          : "Contract not available yet",
    );
  }

  if (!ready) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{t.applicant.contractTitle}</CardTitle>
          <CardDescription>
            {locale === "it"
              ? "Il contratto dimostrativo sarà disponibile dopo la verifica del deposito."
              : "The demonstration contract becomes available after deposit verification."}
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <section className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight">
          {t.applicant.contractTitle}
        </h1>
        <p className="text-sm text-[var(--muted)]">{t.applicant.contractPreview}</p>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>
            {locale === "it"
              ? "Contratto di locazione — bozza demo"
              : "Accommodation contract — demo draft"}
          </CardTitle>
          <CardDescription>
            {property.name} · {property.operator}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm leading-relaxed">
          <p className="rounded-md bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--muted)]">
            {locale === "it"
              ? "Documento dimostrativo. Non ha valore legale e non costituisce firma elettronica."
              : "Demonstration document. Not legally binding and not an electronic signature."}
          </p>

          <div className="space-y-2">
            <div className="flex justify-between gap-3">
              <span className="text-[var(--muted)]">
                {locale === "it" ? "Locatario" : "Tenant"}
              </span>
              <span className="font-medium">
                {applicant?.firstName} {applicant?.lastName}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-[var(--muted)]">{t.applicant.address}</span>
              <span className="text-right font-medium">
                {property.address}, {property.city}
              </span>
            </div>
            {offer ? (
              <div className="flex justify-between gap-3">
                <span className="text-[var(--muted)]">
                  {locale === "it" ? "Alloggio" : "Accommodation"}
                </span>
                <span className="text-right font-medium">
                  {offer.apartment.code} · {offer.room.code} · {offer.bed.code}
                </span>
              </div>
            ) : null}
            {start && end ? (
              <div className="flex justify-between gap-3">
                <span className="text-[var(--muted)]">{t.applicant.rentalPeriod}</span>
                <span className="text-right font-medium">
                  {format(parseISO(start), "d MMM yyyy", { locale: dateLocale })} →{" "}
                  {format(parseISO(end), "d MMM yyyy", { locale: dateLocale })}
                </span>
              </div>
            ) : null}
            {rent != null ? (
              <div className="flex justify-between gap-3">
                <span className="text-[var(--muted)]">{t.applicant.monthlyRent}</span>
                <span className="font-medium">{formatEuro(rent, locale)}</span>
              </div>
            ) : null}
            {deposit != null ? (
              <div className="flex justify-between gap-3">
                <span className="text-[var(--muted)]">{t.applicant.deposit}</span>
                <span className="font-medium">{formatEuro(deposit, locale)}</span>
              </div>
            ) : null}
          </div>

          <div className="space-y-2 border-t border-[var(--border)] pt-3 text-[var(--muted)]">
            <p>
              {locale === "it"
                ? "Condizioni principali (demo): rispetto del regolamento di casa, uso corretto degli spazi comuni, pagamento del canone tramite bonifico entro il giorno 5 di ogni mese, restituzione del badge e della chiave al check-out."
                : "Main conditions (demo): follow house rules, proper use of common areas, rent paid by bank transfer by the 5th of each month, return badge and key at check-out."}
            </p>
          </div>
        </CardContent>
      </Card>

      {application?.status === "contract_ready" ? (
        <Button className="min-h-11 w-full" size="lg" onClick={onAck}>
          {t.applicant.contractAck}
        </Button>
      ) : (
        <Card>
          <CardContent className="py-4 text-sm text-[var(--accent)]">
            {t.applicant.contractAckDone}
            {application?.contractAcknowledgedAt ? (
              <div className="mt-1 text-xs text-[var(--muted)]">
                {format(parseISO(application.contractAcknowledgedAt), "d MMM yyyy HH:mm", {
                  locale: dateLocale,
                })}
              </div>
            ) : null}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
