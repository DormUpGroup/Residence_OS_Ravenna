"use client";

import { useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import { enUS, it } from "date-fns/locale";
import { toast } from "sonner";
import { RoomTypeThumb } from "@/components/media/room-type-media";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/status-badge";
import { Tabs } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  getBedContext,
  paymentStatusForResident,
} from "@/lib/selectors";
import type { Locale, Resident, ResidenceState } from "@/lib/types";
import { formatEuro } from "@/lib/utils";
import { useResidenceStore } from "@/store/use-residence-store";
import { localizeContent } from "@/lib/i18n/content";
import { paymentTypeLabel } from "@/lib/i18n/enum-labels";

/** Resident detail (overview, accommodation, documents, …), shared by Residents and Inbox. */
const selectClass =
  "flex h-9 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--foreground)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]";

const OPEN_MAINTENANCE = new Set([
  "submitted",
  "under_review",
  "assigned",
  "in_progress",
]);

const DRAWER_TABS = [
  { id: "overview", it: "Panoramica", en: "Overview" },
  { id: "accommodation", it: "Alloggio", en: "Accommodation" },
  { id: "documents", it: "Documenti", en: "Documents" },
  { id: "contract", it: "Contratto", en: "Contract" },
  { id: "payments", it: "Pagamenti", en: "Payments" },
  { id: "messages", it: "Messaggi", en: "Messages" },
  { id: "maintenance", it: "Manutenzione", en: "Maintenance" },
  { id: "activity", it: "Attività", en: "Activity" },
] as const;

type DrawerTabId = (typeof DRAWER_TABS)[number]["id"];

export function t(locale: Locale, itText: string, enText: string) {
  return locale === "it" ? itText : enText;
}

export function residentStatusLabel(locale: Locale, status: Resident["status"]) {
  const map: Record<Resident["status"], { it: string; en: string }> = {
    active: { it: "Attivo", en: "Active" },
    leaving: { it: "In uscita", en: "Leaving" },
    alumni: { it: "Ex residente", en: "Alumni" },
  };
  return map[status][locale];
}

export function paymentStatusLabel(locale: Locale, status: ReturnType<typeof paymentStatusForResident>) {
  const map = {
    paid: { it: "Pagato", en: "Paid" },
    pending: { it: "In attesa", en: "Pending" },
    overdue: { it: "Scaduto", en: "Overdue" },
    none: { it: "Nessuno", en: "None" },
  };
  return map[status][locale];
}

export function bedLocation(state: ResidenceState, bedId: string) {
  const ctx = getBedContext(state, bedId);
  if (!ctx?.bed) return { apartment: "—", room: "—", label: "—" };
  const apartment = ctx.apartment?.code ?? "—";
  const room = ctx.room?.code ?? "—";
  return {
    apartment,
    room,
    label: `${apartment} · ${room} · ${ctx.bed.code}`,
  };
}

export function openMaintenanceCount(state: ResidenceState, residentId: string) {
  return state.maintenanceRequests.filter(
    (m) => m.residentId === residentId && OPEN_MAINTENANCE.has(m.status),
  ).length;
}

export function contractForResident(state: ResidenceState, residentId: string) {
  return state.contracts.find((c) => c.residentId === residentId);
}

export function ResidentDetailDrawer({
  residentId,
  open,
  onClose,
  locale,
}: {
  residentId: string | null;
  open: boolean;
  onClose: () => void;
  locale: Locale;
}) {
  const state = useResidenceStore();
  const updateResident = useResidenceStore((s) => s.updateResident);

  const resident = state.residents.find((r) => r.id === residentId);
  const [tab, setTab] = useState<DrawerTabId>("overview");
  const [phone, setPhone] = useState(resident?.phone ?? "");
  const [status, setStatus] = useState<Resident["status"]>(
    resident?.status ?? "active",
  );
  const [notes, setNotes] = useState(resident?.notes ?? "");

  const dateLocale = locale === "it" ? it : enUS;

  const contract = useMemo(
    () => (resident ? contractForResident(state, resident.id) : undefined),
    [state, resident],
  );

  const docs = useMemo(
    () =>
      resident
        ? state.documents.filter(
            (d) => d.ownerType === "resident" && d.ownerId === resident.id,
          )
        : [],
    [state.documents, resident],
  );

  const payments = useMemo(
    () =>
      resident ? state.payments.filter((p) => p.residentId === resident.id) : [],
    [state.payments, resident],
  );

  const conversations = useMemo(
    () =>
      resident
        ? state.conversations.filter(
            (c) =>
              c.participantType === "resident" && c.participantId === resident.id,
          )
        : [],
    [state.conversations, resident],
  );

  const maintenance = useMemo(
    () =>
      resident
        ? state.maintenanceRequests.filter((m) => m.residentId === resident.id)
        : [],
    [state.maintenanceRequests, resident],
  );

  const activity = useMemo(() => {
    if (!resident) return [];
    const contractId = contract?.id;
    return state.activityLog.filter(
      (ev) =>
        ev.detail === resident.id ||
        (contractId && ev.detail === contractId) ||
        ev.detail?.includes(resident.id),
    );
  }, [state.activityLog, resident, contract?.id]);

  if (!resident) {
    return (
      <Drawer
        open={open}
        onClose={onClose}
        title={t(locale, "Residente", "Resident")}
        widthClass="w-[min(92vw,72rem)]"
        placement="center"
      >
        <p className="text-sm text-[var(--muted)]">
          {t(locale, "Record non trovato", "Record not found")}
        </p>
      </Drawer>
    );
  }

  const title = `${resident.firstName} ${resident.lastName}`;
  const bed = bedLocation(state, resident.bedId);
  const ctx = getBedContext(state, resident.bedId);

  function saveProfile() {
    updateResident(resident!.id, {
      phone: phone.trim() || resident!.phone,
      status,
      notes: notes.trim() || undefined,
    });
    toast.success(t(locale, "Profilo aggiornato", "Profile updated"));
  }

  const tabItems = DRAWER_TABS.map((x) => ({
    id: x.id,
    label: t(locale, x.it, x.en),
  }));

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={title}
      description={bed.label}
      widthClass="w-[min(92vw,72rem)]"
      placement="center"
      stableHeight
    >
      <Tabs tabs={tabItems} value={tab} onChange={(id) => setTab(id as DrawerTabId)} />

      <div className="mt-4 min-w-0 space-y-4">
        {tab === "overview" ? (
          <>
            <dl className="grid grid-cols-[minmax(7rem,max-content)_minmax(0,1fr)] items-baseline gap-x-8 gap-y-2.5 text-sm">
              <div className="contents">
                <dt className="text-[var(--muted)]">Email</dt>
                <dd>{resident.email}</dd>
              </div>
              <div className="contents">
                <dt className="text-[var(--muted)]">{t(locale, "Nazionalità", "Nationality")}</dt>
                <dd>{resident.nationality}</dd>
              </div>
              <div className="contents">
                <dt className="text-[var(--muted)]">{t(locale, "Profilo", "Profile")}</dt>
                <dd>
                  {resident.profileType === "student"
                    ? t(locale, "Studente", "Student")
                    : t(locale, "Professionista", "Professional")}
                </dd>
              </div>
              {resident.university ? (
                <div className="contents">
                  <dt className="text-[var(--muted)]">{t(locale, "Università", "University")}</dt>
                  <dd>{resident.university}</dd>
                </div>
              ) : null}
            </dl>

            <section className="space-y-2 rounded-md border border-[var(--border)] bg-[var(--surface-muted)]/40 p-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                {t(locale, "Modifica rapida", "Quick edit")}
              </h3>
              <label className="block space-y-1 text-xs">
                <span className="text-[var(--muted)]">{t(locale, "Telefono", "Phone")}</span>
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="text-[var(--muted)]">
                  {t(locale, "Stato residenza", "Residency status")}
                </span>
                <select
                  className={selectClass}
                  value={status}
                  onChange={(e) => setStatus(e.target.value as Resident["status"])}
                >
                  <option value="active">{residentStatusLabel(locale, "active")}</option>
                  <option value="leaving">{residentStatusLabel(locale, "leaving")}</option>
                  <option value="alumni">{residentStatusLabel(locale, "alumni")}</option>
                </select>
              </label>
              <label className="block space-y-1 text-xs">
                <span className="text-[var(--muted)]">Note</span>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                />
              </label>
              <Button type="button" size="sm" onClick={saveProfile}>
                {t(locale, "Salva", "Save")}
              </Button>
            </section>
          </>
        ) : null}

        {tab === "accommodation" && ctx ? (
          <div className="space-y-3">
          {ctx.room ? (
            <RoomTypeThumb roomType={ctx.room.type} locale={locale} />
          ) : null}
          <dl className="grid grid-cols-[minmax(7rem,max-content)_minmax(0,1fr)] items-baseline gap-x-8 gap-y-2.5 text-sm">
            <div className="contents">
              <dt className="text-[var(--muted)]">{t(locale, "Appartamento", "Apartment")}</dt>
              <dd>{ctx.apartment?.code ?? "—"}</dd>
            </div>
            <div className="contents">
              <dt className="text-[var(--muted)]">{t(locale, "Camera", "Room")}</dt>
              <dd>
                {ctx.room?.code ?? "—"} (
                {ctx.room?.type === "single"
                  ? t(locale, "singola", "single")
                  : t(locale, "doppia", "twin")}
                )
              </dd>
            </div>
            <div className="contents">
              <dt className="text-[var(--muted)]">{t(locale, "Posto letto", "Bed")}</dt>
              <dd>{ctx.bed.code}</dd>
            </div>
            <div className="contents">
              <dt className="text-[var(--muted)]">{t(locale, "Stato letto", "Bed status")}</dt>
              <dd>
                <StatusBadge value={ctx.bed.status} />
              </dd>
            </div>
            <div className="contents">
              <dt className="text-[var(--muted)]">{t(locale, "Date soggiorno", "Stay dates")}</dt>
              <dd>
                {format(parseISO(resident.moveIn), "d MMM yyyy", { locale: dateLocale })}
                {" → "}
                {format(parseISO(resident.moveOut), "d MMM yyyy", { locale: dateLocale })}
              </dd>
            </div>
          </dl>
          </div>
        ) : null}

        {tab === "documents" ? (
          <ul className="space-y-2">
            {docs.length === 0 ? (
              <li className="text-sm text-[var(--muted)]">
                {t(locale, "Nessun documento", "No documents")}
              </li>
            ) : (
              docs.map((doc) => (
                <li
                  key={doc.id}
                  className="rounded-md border border-[var(--border)] px-3 py-2 text-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-medium">{doc.title}</span>
                    <StatusBadge value={doc.reviewStatus} />
                  </div>
                  <div className="mt-1 text-xs text-[var(--muted)]">{doc.fileName}</div>
                </li>
              ))
            )}
          </ul>
        ) : null}

        {tab === "contract" ? (
          contract ? (
            <dl className="grid grid-cols-[minmax(7rem,max-content)_minmax(0,1fr)] items-baseline gap-x-8 gap-y-2.5 text-sm">
              <div className="contents">
                <dt className="text-[var(--muted)]">ID</dt>
                <dd className="font-mono text-xs">{contract.id}</dd>
              </div>
              <div className="contents">
                <dt className="text-[var(--muted)]">{t(locale, "Periodo", "Period")}</dt>
                <dd>
                  {format(parseISO(contract.startDate), "d MMM yyyy", { locale: dateLocale })}
                  {" – "}
                  {format(parseISO(contract.endDate), "d MMM yyyy", { locale: dateLocale })}
                </dd>
              </div>
              <div className="contents">
                <dt className="text-[var(--muted)]">{t(locale, "Canone", "Rent")}</dt>
                <dd>{formatEuro(contract.monthlyRent, locale)}</dd>
              </div>
              <div className="contents">
                <dt className="text-[var(--muted)]">{t(locale, "Deposito", "Deposit")}</dt>
                <dd>{formatEuro(contract.deposit, locale)}</dd>
              </div>
              <div className="contents">
                <dt className="text-[var(--muted)]">{t(locale, "Stato", "Status")}</dt>
                <dd>
                  <StatusBadge value={contract.status} />
                </dd>
              </div>
              {contract.signedAt ? (
                <div className="contents">
                  <dt className="text-[var(--muted)]">{t(locale, "Firmato", "Signed")}</dt>
                  <dd>
                    {format(parseISO(contract.signedAt), "d MMM yyyy", { locale: dateLocale })}
                  </dd>
                </div>
              ) : null}
              {contract.renewalRequested ? (
                <Badge variant="warning" className="col-span-full w-fit">
                  {t(locale, "Rinnovo richiesto", "Renewal requested")}
                </Badge>
              ) : null}
            </dl>
          ) : (
            <p className="text-sm text-[var(--muted)]">
              {t(locale, "Nessun contratto collegato", "No linked contract")}
            </p>
          )
        ) : null}

        {tab === "payments" ? (
          <ul className="space-y-2">
            {payments.length === 0 ? (
              <li className="text-sm text-[var(--muted)]">
                {t(locale, "Nessun pagamento", "No payments")}
              </li>
            ) : (
              payments.map((p) => (
                <li
                  key={p.id}
                  className="flex items-center justify-between gap-2 rounded-md border border-[var(--border)] px-3 py-2 text-sm"
                >
                  <div>
                    <div className="font-medium">
                      {paymentTypeLabel(locale, p.type)} · {formatEuro(p.amount, locale)}
                    </div>
                    <div className="text-xs text-[var(--muted)]">
                      {t(locale, "Scadenza", "Due")}{" "}
                      {format(parseISO(p.dueDate), "d MMM yyyy", { locale: dateLocale })}
                    </div>
                  </div>
                  <StatusBadge value={p.status} />
                </li>
              ))
            )}
          </ul>
        ) : null}

        {tab === "messages" ? (
          <ul className="space-y-2">
            {conversations.length === 0 ? (
              <li className="text-sm text-[var(--muted)]">
                {t(locale, "Nessuna conversazione", "No conversations")}
              </li>
            ) : (
              conversations.map((c) => (
                <li
                  key={c.id}
                  className="rounded-md border border-[var(--border)] px-3 py-2 text-sm"
                >
                  <div className="font-medium">{c.subject}</div>
                  <div className="mt-1 flex items-center gap-2 text-xs text-[var(--muted)]">
                    <StatusBadge value={c.status} />
                    {c.unreadCount > 0 ? (
                      <Badge variant="warning">{c.unreadCount} unread</Badge>
                    ) : null}
                  </div>
                </li>
              ))
            )}
          </ul>
        ) : null}

        {tab === "maintenance" ? (
          <ul className="space-y-2">
            {maintenance.length === 0 ? (
              <li className="text-sm text-[var(--muted)]">
                {t(locale, "Nessuna richiesta", "No requests")}
              </li>
            ) : (
              maintenance.map((m) => (
                <li
                  key={m.id}
                  className="rounded-md border border-[var(--border)] px-3 py-2 text-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-medium">{m.title}</span>
                    <StatusBadge value={m.status} />
                  </div>
                  <p className="mt-1 text-xs text-[var(--muted)] line-clamp-2">{m.description}</p>
                </li>
              ))
            )}
          </ul>
        ) : null}

        {tab === "activity" ? (
          <ul className="max-h-80 space-y-2 overflow-y-auto text-xs">
            {activity.length === 0 ? (
              <li className="text-sm text-[var(--muted)]">
                {t(locale, "Nessuna attività recente", "No recent activity")}
              </li>
            ) : (
              [...activity].reverse().map((ev) => (
                <li key={ev.id} className="rounded-md border border-[var(--border)] px-2 py-1.5">
                  <div className="font-medium">{localizeContent(locale, ev.label)}</div>
                  <div className="text-[var(--muted)]">
                    {localizeContent(locale, ev.actor)} · {format(parseISO(ev.at), "d MMM yyyy HH:mm", { locale: dateLocale })}
                  </div>
                  {ev.detail ? <div className="text-[var(--muted)]">{localizeContent(locale, ev.detail)}</div> : null}
                </li>
              ))
            )}
          </ul>
        ) : null}
      </div>
    </Drawer>
  );
}
