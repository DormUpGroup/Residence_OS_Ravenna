"use client";

import { Fragment, Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { format, parseISO } from "date-fns";
import { enUS, it } from "date-fns/locale";
import { BellRing, CheckCircle2, Search, XCircle } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/manage/page-header";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { paymentStaffActions, type PaymentStaffAction } from "@/lib/payment-actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { paymentMethodLabel } from "@/lib/property-labels";
import { getBedContext, selectOverviewMetrics } from "@/lib/selectors";
import type { Locale, Payment, PaymentStatus, PaymentType, ResidenceState } from "@/lib/types";
import { cn, formatEuro } from "@/lib/utils";
import { NEW_ITEM_CLASS, useUnreadTargets } from "@/hooks/use-unread-targets";
import { useResidenceStore } from "@/store/use-residence-store";
import { demoDateIso } from "@/lib/demo-clock";
import { statusLabel } from "@/lib/i18n/enum-labels";

const selectClass =
  "flex h-9 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--foreground)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]";

function t(locale: Locale, itText: string, enText: string) {
  return locale === "it" ? itText : enText;
}

function payerLabel(state: ResidenceState, payment: Payment) {
  if (payment.residentId) {
    const r = state.residents.find((x) => x.id === payment.residentId);
    if (r) return `${r.firstName} ${r.lastName}`;
  }
  if (payment.applicantId) {
    const a = state.applicants.find((x) => x.id === payment.applicantId);
    if (a) return `${a.firstName} ${a.lastName}`;
  }
  return "—";
}

function typeLabel(locale: Locale, type: PaymentType) {
  const map: Record<PaymentType, { it: string; en: string }> = {
    rent: { it: "Affitto", en: "Rent" },
    deposit: { it: "Deposito", en: "Deposit" },
    laundry: { it: "Lavanderia", en: "Laundry" },
    other: { it: "Altro", en: "Other" },
  };
  return map[type][locale];
}

export default function ManagePaymentsPage() {
  return (
    <Suspense fallback={null}>
      <PaymentsView />
    </Suspense>
  );
}

function PaymentsView() {
  const locale = useResidenceStore((s) => s.locale);
  const state = useResidenceStore();
  const verifyPayment = useResidenceStore((s) => s.verifyPayment);
  const rejectPaymentProof = useResidenceStore((s) => s.rejectPaymentProof);
  const sendPaymentReminder = useResidenceStore((s) => s.sendPaymentReminder);
  const activeStaff = useResidenceStore((s) => s.activeStaff);
  // Verify / mark received / decline always ask first; a reminder is a single click.
  const [pending, setPending] = useState<{ id: string; action: PaymentStaffAction } | null>(null);
  const [reason, setReason] = useState("");

  const focusPaymentId = useSearchParams().get("payment");
  const { isNew, seen } = useUnreadTargets("/manage/payments");
  const [statusFilter, setStatusFilter] = useState<PaymentStatus | "all">("all");
  const [typeFilter, setTypeFilter] = useState<PaymentType | "all">("all");
  const [search, setSearch] = useState("");

  const dateLocale = locale === "it" ? it : enUS;
  const metrics = selectOverviewMetrics(state);

  // Arriving from a task: bring the payment row into view.
  useEffect(() => {
    if (focusPaymentId) {
      document
        .getElementById(`payment-${focusPaymentId}`)
        ?.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }, [focusPaymentId]);

  const depositsPending = useMemo(
    () =>
      state.payments.filter(
        (p) => p.type === "deposit" && (p.status === "pending" || p.status === "proof_submitted"),
      ),
    [state.payments],
  );

  const dueSoon = useMemo(
    () =>
      state.payments.filter(
        (p) =>
          p.status === "pending" &&
          p.type === "rent" &&
          parseISO(p.dueDate) >= parseISO(demoDateIso(0)) &&
          parseISO(p.dueDate) <= parseISO(demoDateIso(15)),
      ),
    [state.payments],
  );

  const overdue = useMemo(
    () => state.payments.filter((p) => p.status === "overdue"),
    [state.payments],
  );

  const outstanding = useMemo(
    () =>
      state.payments.filter((p) =>
        ["pending", "overdue", "proof_submitted"].includes(p.status),
      ),
    [state.payments],
  );

  const outstandingAmount = outstanding.reduce((sum, p) => sum + p.amount, 0);

  // Search text per payment: payer name, room/bed codes and the due date (ISO and as shown).
  const searchText = (p: Payment) => {
    const bedId = p.residentId
      ? state.residents.find((r) => r.id === p.residentId)?.bedId
      : state.applications.find((a) => a.applicantId === p.applicantId)?.assignedBedId;
    const ctx = bedId ? getBedContext(state, bedId) : null;
    const room = ctx
      ? [ctx.apartment?.code, ctx.room?.code, ctx.bed.code].filter(Boolean).join(" ")
      : "";
    const shown = format(parseISO(p.dueDate), "d MMM yyyy", { locale: dateLocale });
    return `${payerLabel(state, p)} ${room} ${p.dueDate} ${shown}`.toLowerCase();
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...state.payments]
      .filter((p) => (q ? searchText(p).includes(q) : true))
      .filter((p) => (statusFilter === "all" ? true : p.status === statusFilter))
      .filter((p) => (typeFilter === "all" ? true : p.type === typeFilter))
      .sort((a, b) => parseISO(b.dueDate).getTime() - parseISO(a.dueDate).getTime());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, statusFilter, typeFilter, search, dateLocale]);

  const pendingPayment = pending ? state.payments.find((p) => p.id === pending.id) : undefined;

  // History by month of the due date (newest first), each with what was expected and received.
  const months = useMemo(() => {
    const groups = new Map<string, Payment[]>();
    for (const p of filtered) {
      const key = p.dueDate.slice(0, 7);
      groups.set(key, [...(groups.get(key) ?? []), p]);
    }
    return [...groups.entries()].map(([key, items]) => ({
      key,
      label: format(parseISO(`${key}-01`), "LLLL yyyy", { locale: dateLocale }),
      items,
      expected: items.filter((p) => p.status !== "cancelled").reduce((sum, p) => sum + p.amount, 0),
      received: items.filter((p) => p.status === "paid").reduce((sum, p) => sum + p.amount, 0),
    }));
  }, [filtered, dateLocale]);

  const handleRemind = (id: string) => {
    if (sendPaymentReminder(id)) {
      toast.success(t(locale, "Promemoria inviato.", "Reminder sent."));
    }
  };

  const confirmPending = () => {
    if (!pending) return;
    const { id, action } = pending;
    if (action === "decline") {
      rejectPaymentProof(id, reason);
      toast.success(t(locale, "Ricevuta rifiutata, il pagatore è stato avvisato.", "Receipt declined, the payer was notified."));
    } else if (verifyPayment(id, { received: action === "mark_received" })) {
      toast.success(
        action === "mark_received"
          ? t(locale, "Pagamento segnato come ricevuto.", "Payment marked as received.")
          : t(locale, "Bonifico verificato e registrato.", "Bank transfer verified and recorded."),
      );
    }
    setPending(null);
    setReason("");
  };

  const dialogTitle = {
    verify: t(locale, "Verificare il pagamento?", "Verify the payment?"),
    mark_received: t(locale, "Segnare come ricevuto?", "Mark as received?"),
    decline: t(locale, "Rifiutare la ricevuta?", "Decline the receipt?"),
    remind: "",
  };
  const dialogText = {
    verify: t(
      locale,
      "Confermi di aver controllato la ricevuta bancaria allegata. Il pagamento risulterà pagato.",
      "You confirm you checked the attached bank receipt. The payment will be marked as paid.",
    ),
    mark_received: t(
      locale,
      "Nessuna ricevuta allegata: confermi che i fondi sono arrivati sul conto. Il pagamento risulterà pagato.",
      "No receipt is attached: you confirm the money reached the account. The payment will be marked as paid.",
    ),
    decline: t(
      locale,
      "Il pagatore riceverà una notifica e potrà allegare una nuova ricevuta.",
      "The payer will be notified and can attach a new receipt.",
    ),
    remind: "",
  };

  return (
    <>
      <PageHeader
        title={t(locale, "Pagamenti", "Payments")}
        description={t(
          locale,
          "Affitti attesi dagli contratti attivi, depositi e storico — verifica manuale bonifici.",
          "Rent expected from active contracts, deposits, and history — manual transfer verification.",
        )}
        crumbs={[
          { label: "Residence OS", href: "/" },
          { label: t(locale, "Gestione", "Manage"), href: "/manage" },
          { label: t(locale, "Pagamenti", "Payments") },
        ]}
      />

      <div className="space-y-4 p-4 md:p-6">
        <section className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          <Card>
            <CardHeader className="pb-1">
              <CardTitle className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted)]">
                {t(locale, "Affitto mensile atteso", "Monthly rent expected")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <AmountDisplay value={formatEuro(metrics.monthRentExpected, locale)} />
              <p className="mt-1 text-[11px] text-[var(--muted)]">
                {t(locale, "Da contratti attivi", "From active contracts")}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-1">
              <CardTitle className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted)]">
                {t(locale, "Depositi in attesa", "Deposits pending")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xl font-semibold tabular-nums">{depositsPending.length}</p>
              <p className="mt-1 text-[11px] text-[var(--muted)]">
                {formatEuro(
                  depositsPending.reduce((s, p) => s + p.amount, 0),
                  locale,
                )}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-1">
              <CardTitle className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted)]">
                {t(locale, "In scadenza / scaduti", "Due / overdue")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xl font-semibold tabular-nums">
                {dueSoon.length} / {overdue.length}
              </p>
              <p className="mt-1 text-[11px] text-[var(--muted)]">
                {t(locale, "Affitti nov–dic", "Rent Nov–Dec")}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-1">
              <CardTitle className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted)]">
                {t(locale, "Saldo da incassare", "Outstanding")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xl font-semibold tabular-nums">{outstanding.length}</p>
              <p className="mt-1 text-[11px] text-[var(--muted)]">
                {formatEuro(outstandingAmount, locale)}
              </p>
            </CardContent>
          </Card>
        </section>

        <Card>
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
            <CardTitle>{t(locale, "Storico pagamenti", "Payment history")}</CardTitle>
            <div className="flex flex-wrap gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[var(--muted)]" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t(locale, "Cerca nome, camera, data…", "Search name, room, date…")}
                  aria-label={t(locale, "Cerca pagamenti", "Search payments")}
                  className={cn(selectClass, "w-60 pl-8")}
                />
              </div>
              <select
                className={selectClass}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as PaymentStatus | "all")}
                aria-label={t(locale, "Filtra stato", "Filter status")}
              >
                <option value="all">{t(locale, "Tutti gli stati", "All statuses")}</option>
                <option value="pending">{statusLabel(locale, "pending")}</option>
                <option value="paid">{statusLabel(locale, "paid")}</option>
                <option value="overdue">{statusLabel(locale, "overdue")}</option>
                <option value="proof_submitted">{statusLabel(locale, "proof_submitted")}</option>
                <option value="cancelled">{statusLabel(locale, "cancelled")}</option>
              </select>
              <select
                className={selectClass}
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as PaymentType | "all")}
                aria-label={t(locale, "Filtra tipo", "Filter type")}
              >
                <option value="all">{t(locale, "Tutti i tipi", "All types")}</option>
                <option value="rent">{typeLabel(locale, "rent")}</option>
                <option value="deposit">{typeLabel(locale, "deposit")}</option>
                <option value="laundry">{typeLabel(locale, "laundry")}</option>
                <option value="other">{typeLabel(locale, "other")}</option>
              </select>
            </div>
          </CardHeader>
          <CardContent className="overflow-x-auto p-0">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] text-[11px] uppercase tracking-wide text-[var(--muted)]">
                  <th className="px-4 py-2 font-medium">{t(locale, "Soggetto", "Payer")}</th>
                  <th className="px-4 py-2 font-medium">{t(locale, "Tipo", "Type")}</th>
                  <th className="px-4 py-2 font-medium">{t(locale, "Importo", "Amount")}</th>
                  <th className="px-4 py-2 font-medium">{t(locale, "Scadenza", "Due")}</th>
                  <th className="px-4 py-2 font-medium">{t(locale, "Stato", "Status")}</th>
                  <th className="px-4 py-2 font-medium">{t(locale, "Riferimento", "Reference")}</th>
                  <th className="px-4 py-2 font-medium" />
                </tr>
              </thead>
              <tbody>
                {months.map((month) => (
                  <Fragment key={month.key}>
                    <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)]/60">
                      <td colSpan={7} className="px-4 py-2">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="text-sm font-semibold capitalize">{month.label}</span>
                          <span className="text-xs text-[var(--muted)]">
                            {month.items.length} {t(locale, "pagamenti", "payments")} ·{" "}
                            {t(locale, "Atteso", "Expected")} {formatEuro(month.expected, locale)} ·{" "}
                            {t(locale, "Ricevuto", "Received")} {formatEuro(month.received, locale)}
                          </span>
                        </div>
                      </td>
                    </tr>
                {month.items.map((payment) => {
                  const actions = paymentStaffActions(payment);
                  return (
                    <tr
                      key={payment.id}
                      id={`payment-${payment.id}`}
                      onClick={() => seen(payment.id)}
                      className={cn(
                        "border-b border-[var(--border)] last:border-0",
                        isNew(payment.id)
                          ? NEW_ITEM_CLASS
                          : cn(
                              "hover:bg-[var(--surface-muted)]/50",
                              payment.id === focusPaymentId && "bg-[var(--accent-soft)]/50",
                            ),
                      )}
                    >
                      <td className="px-4 py-2.5">{payerLabel(state, payment)}</td>
                      <td className="px-4 py-2.5">{typeLabel(locale, payment.type)}</td>
                      <td className="px-4 py-2.5 tabular-nums">
                        {formatEuro(payment.amount, locale)}
                      </td>
                      <td className="px-4 py-2.5 text-[var(--muted)]">
                        {format(parseISO(payment.dueDate), "d MMM yyyy", { locale: dateLocale })}
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusBadge value={payment.status} />
                      </td>
                      <td className="max-w-[140px] truncate px-4 py-2.5 text-xs text-[var(--muted)]">
                        {payment.reference ??
                          (payment.method
                            ? paymentMethodLabel(locale, payment.method)
                            : "—")}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {actions.length > 0 ? (
                          <div className="flex flex-wrap justify-end gap-1.5">
                            {actions.includes("remind") ? (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-8 gap-1"
                                onClick={() => handleRemind(payment.id)}
                              >
                                <BellRing className="h-3.5 w-3.5" />
                                {t(locale, "Ricorda", "Remind")}
                              </Button>
                            ) : null}
                            {actions.includes("mark_received") ? (
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-8"
                                onClick={() => setPending({ id: payment.id, action: "mark_received" })}
                              >
                                {t(locale, "Segna ricevuto", "Mark received")}
                              </Button>
                            ) : null}
                            {actions.includes("verify") ? (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-8 gap-1"
                                onClick={() => setPending({ id: payment.id, action: "verify" })}
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                {t(locale, "Verifica", "Verify")}
                              </Button>
                            ) : null}
                            {actions.includes("decline") ? (
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-8 gap-1"
                                onClick={() => setPending({ id: payment.id, action: "decline" })}
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                {t(locale, "Rifiuta", "Decline")}
                              </Button>
                            ) : null}
                          </div>
                        ) : payment.verifiedBy ? (
                          <span className="text-[11px] text-[var(--muted)]">
                            {payment.verifiedBy}
                          </span>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
                  </Fragment>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 ? (
              <p className="p-4 text-sm text-[var(--muted)]">
                {t(locale, "Nessun pagamento per i filtri selezionati.", "No payments match the filters.")}
              </p>
            ) : null}
          </CardContent>
        </Card>

      </div>

      <ConfirmDialog
        open={pending !== null && pendingPayment !== undefined}
        title={pending ? dialogTitle[pending.action] : ""}
        confirmLabel={t(locale, "Conferma", "Confirm")}
        cancelLabel={t(locale, "Annulla", "Cancel")}
        onConfirm={confirmPending}
        onCancel={() => {
          setPending(null);
          setReason("");
        }}
      >
        {pending && pendingPayment ? (
          <>
            <p className="font-medium text-[var(--foreground)]">
              {payerLabel(state, pendingPayment)} · {typeLabel(locale, pendingPayment.type)} ·{" "}
              {formatEuro(pendingPayment.amount, locale)}
            </p>
            <p>{dialogText[pending.action]}</p>
            {pending.action === "decline" ? (
              <input
                className="h-9 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--foreground)]"
                placeholder={t(locale, "Motivo (facoltativo)", "Reason (optional)")}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            ) : null}
            <p>
              {t(
                locale,
                `L'azione sarà registrata a nome di ${activeStaff}.`,
                `The action will be recorded under ${activeStaff}'s name.`,
              )}
            </p>
          </>
        ) : null}
      </ConfirmDialog>
    </>
  );
}

function AmountDisplay({ value }: { value: string }) {
  return <p className={cn("text-xl font-semibold tabular-nums")}>{value}</p>;
}