"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { differenceInCalendarDays, format, parseISO } from "date-fns";
import { enUS, it } from "date-fns/locale";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { RoomTypeThumb } from "@/components/media/room-type-media";
import { PageHeader } from "@/components/manage/page-header";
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
import { NEW_ITEM_CLASS, useUnreadTargets } from "@/hooks/use-unread-targets";
import { cn } from "@/lib/utils";
import { useResidenceStore } from "@/store/use-residence-store";
import { DEMO_TODAY } from "@/lib/demo-clock";
import { localizeContent } from "@/lib/i18n/content";
import { paymentTypeLabel } from "@/lib/i18n/enum-labels";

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

function t(locale: Locale, itText: string, enText: string) {
  return locale === "it" ? itText : enText;
}

function residentStatusLabel(locale: Locale, status: Resident["status"]) {
  const map: Record<Resident["status"], { it: string; en: string }> = {
    active: { it: "Attivo", en: "Active" },
    leaving: { it: "In uscita", en: "Leaving" },
    alumni: { it: "Ex residente", en: "Alumni" },
  };
  return map[status][locale];
}

function paymentStatusLabel(locale: Locale, status: ReturnType<typeof paymentStatusForResident>) {
  const map = {
    paid: { it: "Pagato", en: "Paid" },
    pending: { it: "In attesa", en: "Pending" },
    overdue: { it: "Scaduto", en: "Overdue" },
    none: { it: "Nessuno", en: "None" },
  };
  return map[status][locale];
}

function bedLocation(state: ResidenceState, bedId: string) {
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

function openMaintenanceCount(state: ResidenceState, residentId: string) {
  return state.maintenanceRequests.filter(
    (m) => m.residentId === residentId && OPEN_MAINTENANCE.has(m.status),
  ).length;
}

function contractForResident(state: ResidenceState, residentId: string) {
  return state.contracts.find((c) => c.residentId === residentId);
}

function ResidentDetailDrawer({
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

function ResidentsPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const locale = useResidenceStore((s) => s.locale);
  const state = useResidenceStore();

  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const dateLocale = locale === "it" ? it : enUS;
  const today = DEMO_TODAY;

  const { isNew, seen } = useUnreadTargets("/manage/residents");

  const openResident = useCallback(
    (id: string) => {
      seen(id);
      setSelectedId(id);
      router.replace(`/manage/residents?id=${id}`, { scroll: false });
    },
    [router, seen],
  );

  const closeResident = useCallback(() => {
    setSelectedId(null);
    router.replace("/manage/residents", { scroll: false });
  }, [router]);

  const urlId = searchParams.get("id");
  const selectedFromUrl =
    urlId && state.residents.some((r) => r.id === urlId) ? urlId : null;
  const effectiveSelectedId = selectedId ?? selectedFromUrl;

  // Arriving by link (e.g. from a task) also counts as having seen the item.
  useEffect(() => {
    if (effectiveSelectedId) seen(effectiveSelectedId);
  }, [effectiveSelectedId, seen]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...state.residents]
      .filter((r) => {
        if (!q) return true;
        const loc = bedLocation(state, r.bedId);
        const hay = [
          r.firstName,
          r.lastName,
          r.email,
          loc.apartment,
          loc.room,
        ]
          .join(" ")
          .toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => a.lastName.localeCompare(b.lastName));
  }, [state, search]);

  return (
    <>
      <PageHeader
        title={t(locale, "Residenti", "Residents")}
        description={t(
          locale,
          "Rubrica residenti con dettaglio operativo",
          "Resident directory with operational detail",
        )}
        crumbs={[
          { label: "Residence OS", href: "/" },
          { label: t(locale, "Gestione", "Manage"), href: "/manage" },
          { label: t(locale, "Residenti", "Residents") },
        ]}
      />

      <div className="space-y-4 p-4 md:p-6">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[var(--muted)]" />
          <Input
            className="pl-8"
            placeholder={t(locale, "Cerca nome, appartamento, email…", "Search name, apartment, email…")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
          <table className="w-full min-w-[960px] text-left text-sm">
            <thead className="border-b border-[var(--border)] bg-[var(--surface-muted)] text-[11px] uppercase tracking-wide text-[var(--muted)]">
              <tr>
                <th className="sticky left-0 z-[1] bg-[var(--surface-muted)] shadow-[inset_-1px_0_0_var(--border)] px-3 py-2 font-medium">{t(locale, "Nome", "Name")}</th>
                <th className="px-3 py-2 font-medium">{t(locale, "Appartamento", "Apartment")}</th>
                <th className="px-3 py-2 font-medium">{t(locale, "Camera", "Room")}</th>
                <th className="px-3 py-2 font-medium">{t(locale, "Contratto", "Contract dates")}</th>
                <th className="px-3 py-2 font-medium">{t(locale, "Pagamenti", "Payment status")}</th>
                <th className="px-3 py-2 font-medium">{t(locale, "Manutenzione", "Open requests")}</th>
                <th className="px-3 py-2 font-medium">{t(locale, "Residenza", "Residency status")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((resident) => {
                const loc = bedLocation(state, resident.bedId);
                const contract = contractForResident(state, resident.id);
                const payStatus = paymentStatusForResident(state, resident.id);
                const openMaint = openMaintenanceCount(state, resident.id);
                const start = contract?.startDate ?? resident.moveIn;
                const end = contract?.endDate ?? resident.moveOut;

                return (
                  <tr
                    key={resident.id}
                    className={cn(
                      "cursor-pointer border-b border-[var(--border)]",
                      // Opaque row colours: the pinned name cell inherits them.
                      isNew(resident.id)
                        ? NEW_ITEM_CLASS
                        : "bg-[var(--background)] hover:bg-[var(--surface-muted)]",
                    )}
                    onClick={() => openResident(resident.id)}
                  >
                    <td className="sticky left-0 z-[1] bg-inherit shadow-[inset_-1px_0_0_var(--border)] px-3 py-2.5 font-medium">
                      {resident.firstName} {resident.lastName}
                    </td>
                    <td className="px-3 py-2.5">{loc.apartment}</td>
                    <td className="px-3 py-2.5">{loc.room}</td>
                    <td className="px-3 py-2.5 text-xs text-[var(--muted)]">
                      {format(parseISO(start), "d MMM yy", { locale: dateLocale })}
                      {" – "}
                      {format(parseISO(end), "d MMM yy", { locale: dateLocale })}
                      {contract && differenceInCalendarDays(parseISO(contract.endDate), today) <= 60 ? (
                        <Badge variant="warning" className="ml-1.5">
                          {t(locale, "in scadenza", "expiring")}
                        </Badge>
                      ) : null}
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusBadge value={paymentStatusLabel(locale, payStatus)} />
                    </td>
                    <td className="px-3 py-2.5 tabular-nums">
                      {openMaint > 0 ? (
                        <Badge variant="warning">{openMaint}</Badge>
                      ) : (
                        <span className="text-[var(--muted)]">0</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusBadge value={residentStatusLabel(locale, resident.status)} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {rows.length === 0 ? (
            <p className="p-4 text-center text-sm text-[var(--muted)]">
              {t(locale, "Nessun residente trovato", "No residents found")}
            </p>
          ) : null}
        </div>
      </div>

      <ResidentDetailDrawer
        key={effectiveSelectedId ?? "closed"}
        residentId={effectiveSelectedId}
        open={effectiveSelectedId !== null}
        onClose={closeResident}
        locale={locale}
      />
    </>
  );
}

export default function ResidentsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-[var(--muted)]">Loading…</div>}>
      <ResidentsPageContent />
    </Suspense>
  );
}