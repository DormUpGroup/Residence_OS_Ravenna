"use client";

import { useState } from "react";
import Link from "next/link";
import { format, parseISO } from "date-fns";
import { enUS, it } from "date-fns/locale";
import { ArrowLeft } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getActiveResidentContext } from "@/lib/resident-context";
import { formatEuro } from "@/lib/utils";
import { NEW_ITEM_CLASS, useUnreadTargets } from "@/hooks/use-unread-targets";
import { cn } from "@/lib/utils";
import { useResidenceStore } from "@/store/use-residence-store";
import { paymentTypeLabel, statusLabel } from "@/lib/i18n/enum-labels";

function paymentBadgeVariant(status: string) {
  if (status === "overdue") return "danger" as const;
  if (status === "paid") return "default" as const;
  if (status === "proof_submitted") return "warning" as const;
  return "secondary" as const;
}

export default function PaymentsPage() {
  const locale = useResidenceStore((s) => s.locale);
  const submitPaymentProof = useResidenceStore((s) => s.submitPaymentProof);
  const ctx = useResidenceStore(getActiveResidentContext);
  const t = getDictionary(locale);
  const dateLocale = locale === "it" ? it : enUS;
  const [note, setNote] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // "Pay" shows the bank details and, once the transfer is done, sends the receipt for checking.
  const [payingId, setPayingId] = useState<string | null>(null);
  const { isNew, seen } = useUnreadTargets("/resident/payments", "resident");

  if (!ctx?.resident) return null;

  const { nextRent, payments, deposit, outstandingBalance } = ctx;
  const targetId =
    selectedId ??
    nextRent?.id ??
    payments.find((p) => p.status === "pending" || p.status === "overdue")?.id ??
    null;

  return (
    <div className="space-y-4">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/resident">
          <ArrowLeft className="h-4 w-4" />
          {t.common.back}
        </Link>
      </Button>

      <div>
        <h1 className="text-xl font-semibold tracking-tight">{t.nav.payments}</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">{t.resident.description}</p>
      </div>

      <Card>
        <CardHeader>
          <CardDescription>{t.resident.nextRent}</CardDescription>
          <CardTitle className="text-2xl tabular-nums">
            {nextRent ? formatEuro(nextRent.amount, locale) : t.resident.none}
          </CardTitle>
        </CardHeader>
        {nextRent ? (
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">{t.resident.dueOn}</span>
              <span className="font-medium">
                {format(parseISO(nextRent.dueDate), "d MMMM yyyy", { locale: dateLocale })}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">{t.common.status}</span>
              <Badge variant={paymentBadgeVariant(nextRent.status)}>
                {nextRent.status === "proof_submitted"
                  ? t.resident.proofSubmitted
                  : statusLabel(locale, nextRent.status)}
              </Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">{t.resident.outstandingBalance}</span>
              <span className="font-semibold tabular-nums">
                {formatEuro(outstandingBalance, locale)}
              </span>
            </div>
          </CardContent>
        ) : null}
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t.resident.depositStatus}</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-between text-sm">
          {deposit ? (
            <>
              <span className="tabular-nums">{formatEuro(deposit.amount, locale)}</span>
              <Badge variant={paymentBadgeVariant(deposit.status)}>{statusLabel(locale, deposit.status)}</Badge>
            </>
          ) : (
            <span className="text-[var(--muted)]">{t.resident.none}</span>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t.resident.bankInstructions}</CardTitle>
          <CardDescription>{t.resident.bankDisclaimer}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 rounded-md bg-[var(--surface-muted)] p-3 font-mono text-xs">
          <div>Beneficiario: Ravimm S.p.A.</div>
          <div>IBAN: IT60 X054 2811 1010 0000 0123 456</div>
          <div>BIC: BPMOIT22XXX</div>
          <div>Causale: {nextRent?.reference ?? "RENT-RES"} — Via Marconi</div>
        </CardContent>
      </Card>

      {payments.some((p) => p.status === "proof_submitted") ? (
        <Card className="border-amber-300 bg-amber-50">
          <CardContent className="py-4 text-sm">
            <div className="font-medium">
              {locale === "it" ? "Pagamento in attesa" : "Payment pending"}
            </div>
            <p className="mt-1 text-[var(--muted)]">
              {locale === "it"
                ? "L'amministrazione sta elaborando il tuo pagamento. Riceverai una notifica appena verificato."
                : "The administration is processing your payment. You will be notified once it is verified."}
            </p>
          </CardContent>
        </Card>
      ) : null}

      {payments
        .filter((p) => p.proofRejectedAt && p.status !== "proof_submitted" && p.status !== "paid")
        .map((p) => (
          <Card key={p.id} className="border-[var(--danger)]/40">
            <CardContent className="py-4 text-sm text-[var(--danger)]">
              {locale === "it" ? "Ricevuta rifiutata" : "Receipt declined"} ·{" "}
              {paymentTypeLabel(locale, p.type)}
              {p.proofRejectionReason ? `: ${p.proofRejectionReason}` : ""}.{" "}
              {locale === "it" ? "Allega una nuova ricevuta." : "Please attach a new receipt."}
            </CardContent>
          </Card>
        ))}

      {targetId ? (
        <Card>
          <CardHeader>
            <CardTitle>{t.resident.submitProof}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <select
              className="h-11 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
              value={targetId}
              onChange={(e) => setSelectedId(e.target.value)}
            >
              {payments
                .filter(
                  (p) =>
                    p.status === "pending" ||
                    p.status === "overdue" ||
                    p.status === "proof_submitted",
                )
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {paymentTypeLabel(locale, p.type)} · {formatEuro(p.amount, locale)} · {p.dueDate}
                  </option>
                ))}
            </select>
            <textarea
              className="min-h-20 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm"
              placeholder={t.resident.proofNote}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <Button
              className="w-full"
              disabled={
                payments.find((p) => p.id === targetId)?.status === "proof_submitted"
              }
              onClick={() => {
                submitPaymentProof(targetId, note, `bonifico-${targetId}.pdf`);
                setNote("");
                toast.success(t.resident.proofSubmitted);
              }}
            >
              {t.resident.attachDemoFile}
            </Button>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>{t.resident.paymentHistory}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {payments.map((payment) => (
            <div
              key={payment.id}
              onClick={() => seen(payment.id)}
              className={cn(
                "flex items-center justify-between gap-3 rounded-md border border-[var(--border)] px-3 py-2.5",
                isNew(payment.id) && NEW_ITEM_CLASS,
              )}
            >
              <div>
                <div className="text-sm font-medium">{paymentTypeLabel(locale, payment.type)}</div>
                <div className="text-xs text-[var(--muted)]">
                  {format(parseISO(payment.dueDate), "d MMM yyyy", { locale: dateLocale })}
                  {payment.reference ? ` · ${payment.reference}` : ""}
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm font-semibold tabular-nums">
                  {formatEuro(payment.amount, locale)}
                </div>
                <Badge variant={paymentBadgeVariant(payment.status)} className="mt-1">
                  {payment.status === "proof_submitted"
                    ? t.manage.proofSubmitted
                    : statusLabel(locale, payment.status)}
                </Badge>
                {payment.paidAt ? (
                  <div className="mt-1 text-[11px] text-[var(--muted)]">
                    {locale === "it" ? "Pagato il" : "Paid on"}{" "}
                    {format(parseISO(payment.paidAt), "d MMM yyyy", { locale: dateLocale })}
                  </div>
                ) : null}
                {payment.status === "pending" || payment.status === "overdue" ? (
                  <Button size="sm" className="mt-2" onClick={() => setPayingId(payment.id)}>
                    {locale === "it" ? "Paga" : "Pay"}
                  </Button>
                ) : null}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={payingId !== null}
        title={
          payingId
            ? `${locale === "it" ? "Paga" : "Pay"} ${formatEuro(
                payments.find((p) => p.id === payingId)?.amount ?? 0,
                locale,
              )}`
            : ""
        }
        confirmLabel={locale === "it" ? "Ho pagato" : "I have paid"}
        cancelLabel={locale === "it" ? "Annulla" : "Cancel"}
        onConfirm={() => {
          if (!payingId) return;
          submitPaymentProof(payingId, "", `bonifico-${payingId}.pdf`);
          toast.success(t.resident.proofSubmitted);
          setPayingId(null);
        }}
        onCancel={() => setPayingId(null)}
      >
        {payingId ? (
          <>
            <p>
              {locale === "it"
                ? "Fai un bonifico con i dati qui sotto, poi conferma. L'amministrazione verificherà il pagamento."
                : "Make a bank transfer with the details below, then confirm. The administration will verify the payment."}
            </p>
            <div className="space-y-1 rounded-md bg-[var(--surface-muted)] p-3 font-mono text-xs text-[var(--foreground)]">
              <div>Beneficiario: Ravimm S.p.A.</div>
              <div>IBAN: IT60 X054 2811 1010 0000 0123 456</div>
              <div>BIC: BPMOIT22XXX</div>
              <div>
                Causale: {payments.find((p) => p.id === payingId)?.reference ?? "RENT-RES"} — Via Marconi
              </div>
            </div>
          </>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
