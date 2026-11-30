"use client";

import { format, parseISO } from "date-fns";
import { enUS, it } from "date-fns/locale";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useActiveApplicant } from "@/hooks/use-active-applicant";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { formatEuro } from "@/lib/utils";
import { useResidenceStore } from "@/store/use-residence-store";
import { statusLabel } from "@/lib/i18n/enum-labels";

export default function ApplicantPaymentsPage() {
  const { locale, application, deposit, offer } = useActiveApplicant();
  const submitPaymentProof = useResidenceStore((s) => s.submitPaymentProof);
  const t = getDictionary(locale);
  const dateLocale = locale === "it" ? it : enUS;

  const amount = deposit?.amount ?? offer?.deposit;
  const canSubmit =
    Boolean(deposit) &&
    (deposit?.status === "pending" || deposit?.status === "overdue") &&
    Boolean(application) &&
    (application?.status === "deposit_pending" ||
      application?.status === "documents_pending");

  function onSubmitProof() {
    if (!deposit) return;
    submitPaymentProof(
      deposit.id,
      locale === "it"
        ? "Prova di bonifico"
        : "Bank transfer proof",
      `bonifico-${deposit.reference ?? deposit.id}.pdf`,
    );
    toast.success(
      locale === "it" ? "Prova inviata" : "Proof submitted",
    );
  }

  return (
    <div className="space-y-4">
      <section className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight">
          {t.applicant.paymentsTitle}
        </h1>
        <p className="text-sm text-[var(--muted)]">{t.applicant.demoBankNotice}</p>
      </section>

      {!deposit && application?.status !== "deposit_pending" ? (
        <Card>
          <CardHeader>
            <CardTitle>{t.applicant.paymentsTitle}</CardTitle>
            <CardDescription>
              {locale === "it"
                ? "Le istruzioni del deposito appariranno dopo l'approvazione dei documenti."
                : "Deposit instructions appear after documents are approved."}
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <>
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>
                  {amount != null ? formatEuro(amount, locale) : "—"}
                </CardTitle>
                <Badge variant="warning">
                  {statusLabel(locale, deposit?.status ?? "pending")}
                </Badge>
              </div>
              <CardDescription>{t.applicant.deposit}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-[var(--muted)]">{t.applicant.dueDate}</span>
                <span className="font-medium">
                  {deposit?.dueDate
                    ? format(parseISO(deposit.dueDate), "d MMM yyyy", {
                        locale: dateLocale,
                      })
                    : "—"}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[var(--muted)]">{t.applicant.bankName}</span>
                <span className="font-medium">Banca di Ravenna</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[var(--muted)]">{t.applicant.iban}</span>
                <span className="font-mono text-xs font-medium">
                  IT60 X054 2811 1010 0000 0123 456
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[var(--muted)]">{t.applicant.paymentReference}</span>
                <span className="font-mono text-xs font-medium">
                  {deposit?.reference ?? "DEP-RES"}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[var(--muted)]">
                  {t.applicant.verificationStatus}
                </span>
                <span className="font-medium">
                  {deposit?.verifiedBy
                    ? locale === "it"
                      ? `Verificato da ${deposit.verifiedBy}`
                      : `Verified by ${deposit.verifiedBy}`
                    : deposit?.status === "proof_submitted"
                      ? t.applicant.proofPending
                      : locale === "it"
                        ? "In attesa"
                        : "Pending"}
                </span>
              </div>
            </CardContent>
          </Card>

          {canSubmit ? (
            <Button className="min-h-11 w-full" size="lg" onClick={onSubmitProof}>
              {t.applicant.submitProof}
            </Button>
          ) : null}

          {deposit?.proofRejectedAt && deposit.status !== "proof_submitted" && deposit.status !== "paid" ? (
            <Card className="border-[var(--danger)]/40">
              <CardContent className="py-4 text-sm text-[var(--danger)]">
                {locale === "it" ? "Ricevuta rifiutata" : "Receipt declined"}
                {deposit.proofRejectionReason ? `: ${deposit.proofRejectionReason}` : ""}.{" "}
                {locale === "it" ? "Allega una nuova ricevuta." : "Please attach a new receipt."}
              </CardContent>
            </Card>
          ) : null}

          {deposit?.status === "proof_submitted" ? (
            <Card className="border-amber-300 bg-amber-50">
              <CardContent className="py-4 text-sm text-[var(--foreground)]">
                <div className="font-medium">
                  {locale === "it" ? "Pagamento in attesa" : "Payment pending"}
                </div>
                <p className="mt-1 text-[var(--muted)]">
                  {locale === "it"
                    ? "L'amministrazione sta elaborando il tuo pagamento. Riceverai una notifica appena verificato."
                    : "The administration is processing your payment. You will be notified once it is verified."}
                </p>
                {deposit.proofFileName ? (
                  <div className="mt-2 font-mono text-xs text-[var(--foreground)]">
                    {deposit.proofFileName}
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ) : null}

          {deposit?.status === "paid" ? (
            <Card>
              <CardContent className="py-4 text-sm text-[var(--accent)]">
                {locale === "it"
                  ? "Deposito verificato. Puoi procedere al contratto."
                  : "Deposit verified. You can proceed to the contract."}
              </CardContent>
            </Card>
          ) : null}
        </>
      )}
    </div>
  );
}
