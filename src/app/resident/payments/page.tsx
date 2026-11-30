"use client";

import { useState } from "react";
import Link from "next/link";
import { format, parseISO } from "date-fns";
import { enUS, it } from "date-fns/locale";
import { ArrowLeft, CreditCard, Landmark } from "lucide-react";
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

/** Soft tint for a payment that still needs paying: yellow while pending, red once overdue. */
function paymentTint(status: string) {
  if (status === "overdue") return "border-red-200 bg-red-50";
  if (status === "pending") return "border-amber-200 bg-amber-50";
  return "";
}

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
  // Pay opens a choice: bank transfer (details, then the receipt) or online card checkout.
  const [payMethod, setPayMethod] = useState<"choose" | "bank" | "card">("choose");
  const payOnline = useResidenceStore((s) => s.payOnline);
  const closePay = () => {
    setPayingId(null);
    setPayMethod("choose");
  };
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

      <Card className={cn(nextRent && paymentTint(nextRent.status))}>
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
              <div className="flex items-center gap-3">
                <Badge variant={paymentBadgeVariant(nextRent.status)}>
                  {nextRent.status === "proof_submitted"
                    ? t.resident.proofSubmitted
                    : statusLabel(locale, nextRent.status)}
                </Badge>
                {nextRent.status === "pending" || nextRent.status === "overdue" ? (
                  <Button
                    size="sm"
                    onClick={() => {
                      setPayMethod("choose");
                      setPayingId(nextRent.id);
                    }}
                  >
                    {locale === "it" ? "Paga" : "Pay"}
                  </Button>
                ) : null}
              </div>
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
                paymentTint(payment.status),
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
                <div className="mt-1 flex flex-wrap items-center justify-end gap-3">
                <Badge variant={paymentBadgeVariant(payment.status)}>
                  {payment.status === "proof_submitted"
                    ? t.manage.proofSubmitted
                    : statusLabel(locale, payment.status)}
                </Badge>
                {payment.status === "pending" || payment.status === "overdue" ? (
                  <Button size="sm" onClick={() => {
                      setPayMethod("choose");
                      setPayingId(payment.id);
                    }}>
                    {locale === "it" ? "Paga" : "Pay"}
                  </Button>
                ) : null}
                </div>
                {payment.paidAt ? (
                  <div className="mt-1 text-[11px] text-[var(--muted)]">
                    {locale === "it" ? "Pagato il" : "Paid on"}{" "}
                    {format(parseISO(payment.paidAt), "d MMM yyyy", { locale: dateLocale })}
                  </div>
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
        confirmLabel={
          payMethod === "bank"
            ? locale === "it" ? "Ho pagato" : "I have paid"
            : payMethod === "card"
              ? `${locale === "it" ? "Paga" : "Pay"} ${formatEuro(
                  payments.find((p) => p.id === payingId)?.amount ?? 0,
                  locale,
                )}`
              : ""
        }
        cancelLabel={locale === "it" ? "Annulla" : "Cancel"}
        onConfirm={() => {
          if (!payingId) return;
          if (payMethod === "card") {
            payOnline(payingId);
            toast.success(locale === "it" ? "Pagamento ricevuto" : "Payment received");
          } else {
            submitPaymentProof(payingId, "", `bonifico-${payingId}.pdf`);
            toast.success(t.resident.proofSubmitted);
          }
          closePay();
        }}
        onCancel={closePay}
      >
        {payingId && payMethod === "choose" ? (
          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={() => setPayMethod("bank")}
              className="flex h-24 flex-col items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] transition-colors hover:border-[var(--accent)]"
            >
              <Landmark className="h-6 w-6" />
              <span className="text-sm font-medium">
                {locale === "it" ? "Bonifico" : "Bank transfer"}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setPayMethod("card")}
              aria-label="Stripe"
              className="flex h-24 flex-col items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] transition-colors hover:border-[var(--accent)]"
            >
              <span className="text-2xl font-bold tracking-tight text-[#635bff]">stripe</span>
              <span className="flex items-center gap-1 text-xs text-[var(--muted)]">
                <CreditCard className="h-3.5 w-3.5" />
                {locale === "it" ? "Carta" : "Card"}
              </span>
            </button>
          </div>
        ) : null}
        {payingId && payMethod === "card" ? (
          <div className="space-y-3 text-[var(--foreground)]">
            <p className="text-[var(--muted)]">
              {locale === "it"
                ? "Pagamento sicuro con carta tramite Stripe."
                : "Secure card payment through Stripe."}
            </p>
            <div className="space-y-2 rounded-lg border border-[var(--border)] p-3">
              <div className="text-lg font-bold tracking-tight text-[#635bff]">stripe</div>
              <div className="rounded-md border border-[var(--border)] px-3 py-2 font-mono text-xs">
                4242 4242 4242 4242
              </div>
              <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                <div className="rounded-md border border-[var(--border)] px-3 py-2">12 / 28</div>
                <div className="rounded-md border border-[var(--border)] px-3 py-2">123</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPayMethod("choose")}
              className="text-xs text-[var(--accent)]"
            >
              {locale === "it" ? "← Cambia metodo" : "← Change method"}
            </button>
          </div>
        ) : null}
        {payingId && payMethod === "bank" ? (
          <>
            <button
              type="button"
              onClick={() => setPayMethod("choose")}
              className="text-xs text-[var(--accent)]"
            >
              {locale === "it" ? "← Cambia metodo" : "← Change method"}
            </button>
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
