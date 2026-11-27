"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  differenceInCalendarDays,
  format,
  isBefore,
  parseISO,
  startOfDay,
} from "date-fns";
import { enUS, it } from "date-fns/locale";
import { ChevronRight, X } from "lucide-react";
import { PersonAvatar } from "@/components/media/person-avatar";
import { RoomTypeGallery } from "@/components/media/room-type-media";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { Tabs } from "@/components/ui/tabs";
import {
  BED_STATUS_DOT,
  bedDayStatusLabel,
} from "@/lib/occupancy-labels";
import {
  apartmentMapSnapshot,
  type BedDayStatus,
} from "@/lib/selectors";
import type {
  Contract,
  Locale,
  MaintenanceRequest,
  ResidenceState,
  Resident,
} from "@/lib/types";
import { cn, formatEuro } from "@/lib/utils";

type Snapshot = ReturnType<typeof apartmentMapSnapshot>[number];
type RoomBlock = Snapshot["rooms"][number];
type BedRow = RoomBlock["beds"][number];
type DetailTab = "overview" | "contracts" | "maintenance";

const OPEN_MAINTENANCE = new Set([
  "open",
  "assigned",
  "in_progress",
  "under_review",
]);

function t(locale: Locale, itText: string, enText: string) {
  return locale === "it" ? itText : enText;
}

function contractExpired(resident: Resident, asOf: Date) {
  return isBefore(parseISO(resident.moveOut), startOfDay(asOf));
}

function occupancyHeadline(
  locale: Locale,
  occupied: number,
  total: number,
): { label: string; status: BedDayStatus } {
  if (total === 0) {
    return {
      label: t(locale, "Nessun posto", "No beds"),
      status: "available",
    };
  }
  if (occupied === 0) {
    return {
      label: t(locale, "Libero", "Vacant"),
      status: "available",
    };
  }
  if (occupied >= total) {
    return {
      label: t(locale, "Completamente occupato", "Fully occupied"),
      status: "occupied",
    };
  }
  return {
    label: t(locale, "Parzialmente occupato", "Partially occupied"),
    status: "occupied",
  };
}

function StatusDotLabel({
  locale,
  status,
}: {
  locale: Locale;
  status: BedDayStatus;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-[var(--foreground)]">
      <span
        className={cn("h-2 w-2 shrink-0 rounded-full", BED_STATUS_DOT[status])}
        aria-hidden
      />
      {bedDayStatusLabel(locale, status)}
    </span>
  );
}

export function ApartmentDetailModal({
  locale,
  state,
  item,
  open,
  asOf,
  onClose,
  onOpenBed,
  onViewCalendar,
}: {
  locale: Locale;
  state: ResidenceState;
  item: Snapshot | null;
  open: boolean;
  asOf: Date;
  onClose: () => void;
  onOpenBed: (bedId: string) => void;
  onViewCalendar?: () => void;
}) {
  const dateLocale = locale === "it" ? it : enUS;
  const apartmentKey = item?.apartment.id ?? null;
  const [tab, setTab] = useState<DetailTab>("overview");
  const [tabApartmentId, setTabApartmentId] = useState<string | null>(null);
  const activeTab =
    open && apartmentKey === tabApartmentId ? tab : "overview";

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  const derived = useMemo(() => {
    if (!item) return null;

    const occupancyPct = item.total
      ? Math.round((item.occupied / item.total) * 100)
      : 0;

    const singleCount = item.rooms.filter((r) => r.room.type === "single").length;
    const twinCount = item.rooms.filter((r) => r.room.type === "twin").length;
    const monthlyRent = item.rooms.reduce((sum, r) => sum + r.room.monthlyRent, 0);

    const nextDeparture = item.beds
      .map((b) => b.resident)
      .filter((r): r is Resident => Boolean(r))
      .filter((r) => !isBefore(parseISO(r.moveOut), startOfDay(asOf)))
      .sort(
        (a, b) =>
          parseISO(a.moveOut).getTime() - parseISO(b.moveOut).getTime(),
      )[0];

    const openMaintenance = state.maintenanceRequests.filter(
      (m) =>
        m.apartmentId === item.apartment.id && OPEN_MAINTENANCE.has(m.status),
    );

    const bedIds = new Set(item.beds.map((b) => b.bed.id));
    const residentIds = new Set(
      item.beds
        .map((b) => b.resident?.id)
        .filter((id): id is string => Boolean(id)),
    );

    const contracts = state.contracts.filter(
      (c) =>
        (c.bedId && bedIds.has(c.bedId)) ||
        (c.residentId && residentIds.has(c.residentId)),
    );

    const primaryRoomType =
      item.rooms.find((r) => r.room.type === "twin")?.room.type ??
      item.rooms[0]?.room.type ??
      "single";

    const roomsLabel = [
      singleCount > 0
        ? `${singleCount} ${t(locale, "singole", "single")}`
        : null,
      twinCount > 0 ? `${twinCount} ${t(locale, "doppie", "twin")}` : null,
    ]
      .filter(Boolean)
      .join(" · ");

    return {
      occupancyPct,
      monthlyRent,
      nextDeparture,
      openMaintenance,
      contracts,
      primaryRoomType,
      roomsLabel,
      headline: occupancyHeadline(locale, item.occupied, item.total),
    };
  }, [item, state.maintenanceRequests, state.contracts, asOf, locale]);

  if (!open || !item || !derived) return null;

  const {
    occupancyPct,
    monthlyRent,
    nextDeparture,
    openMaintenance,
    contracts,
    primaryRoomType,
    roomsLabel,
    headline,
  } = derived;

  const showContractsTab = contracts.length > 0;
  const showMaintenanceTab = openMaintenance.length > 0;
  const showTabs = showContractsTab || showMaintenanceTab;

  const tabs = [
    { id: "overview", label: t(locale, "Panoramica", "Overview") },
    ...(showContractsTab
      ? [{ id: "contracts", label: t(locale, "Contratti", "Contracts") }]
      : []),
    ...(showMaintenanceTab
      ? [
          {
            id: "maintenance",
            label: `${t(locale, "Manutenzione", "Maintenance")} (${openMaintenance.length})`,
          },
        ]
      : []),
  ];

  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto p-3 sm:p-6">
      <button
        type="button"
        aria-label={t(locale, "Chiudi", "Close")}
        className="absolute inset-0 bg-stone-900/45"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="apartment-detail-title"
        className="relative z-10 my-2 flex w-full max-w-[1000px] flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-lg"
        style={{ maxHeight: "90dvh" }}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex shrink-0 items-start justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-6 py-3.5">
          <div className="min-w-0">
            <h2
              id="apartment-detail-title"
              className="flex flex-wrap items-baseline gap-x-2 text-[var(--foreground)]"
            >
              <span className="text-lg font-semibold tracking-tight">
                {item.apartment.code}
              </span>
              <span className="text-sm font-normal text-[var(--muted)]">
                {item.apartment.label}
              </span>
            </h2>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              {item.kind === "type1"
                ? t(locale, "Tipo 1 · Camere singole", "Type 1 · Single rooms")
                : t(locale, "Tipo 2 · Camere doppie", "Type 2 · Twin rooms")}
              {" · "}
              {t(locale, "Piano", "Floor")} {item.apartment.floor}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-[var(--surface-muted)] px-2.5 py-1 text-xs font-medium text-[var(--foreground)]">
              <span
                className={cn(
                  "h-2 w-2 rounded-full",
                  BED_STATUS_DOT[headline.status],
                )}
                aria-hidden
              />
              {headline.label}
            </span>
            <Button size="icon" variant="ghost" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {showTabs ? (
          <div className="shrink-0 px-6 pt-1">
            <Tabs
              tabs={tabs}
              value={activeTab}
              onChange={(id) => {
                setTabApartmentId(item.apartment.id);
                setTab(id as DetailTab);
              }}
            />
          </div>
        ) : null}

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
          {activeTab === "overview" ? (
            <div className="space-y-5">
              <div className="grid gap-5 md:grid-cols-[minmax(0,40%)_minmax(0,1fr)]">
                {/* Gallery — below ops on mobile */}
                <div className="order-2 md:order-1">
                  <RoomTypeGallery
                    roomType={primaryRoomType}
                    locale={locale}
                    preload
                    compact
                    maxHeight={200}
                  />
                </div>

                {/* Operational overview */}
                <div className="order-1 space-y-3.5 md:order-2">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
                      {t(locale, "Occupazione", "Occupancy")}
                    </p>
                    <div className="mt-1 flex items-baseline justify-between gap-3">
                      <p className="text-base font-semibold tabular-nums text-[var(--foreground)]">
                        {item.occupied} / {item.total}{" "}
                        {t(locale, "posti occupati", "beds occupied")}
                      </p>
                      <span className="text-sm font-medium tabular-nums text-[var(--muted)]">
                        {occupancyPct}%
                      </span>
                    </div>
                    <div
                      className="mt-2.5 h-2 overflow-hidden rounded-full bg-[var(--surface-muted)]"
                      role="progressbar"
                      aria-valuenow={occupancyPct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <div
                        className="h-full rounded-full bg-accent transition-[width]"
                        style={{ width: `${occupancyPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <MetaCard
                      label={t(locale, "Stanze", "Rooms")}
                      value={roomsLabel || String(item.rooms.length)}
                    />
                    {monthlyRent > 0 ? (
                      <MetaCard
                        label={t(locale, "Affitto mensile", "Monthly rent")}
                        value={formatEuro(monthlyRent, locale)}
                      />
                    ) : (
                      <MetaCard
                        label={t(locale, "Affitto mensile", "Monthly rent")}
                        value="—"
                      />
                    )}
                    <MetaCard
                      label={t(locale, "Stato", "Status")}
                      value={
                        item.apartment.status === "active"
                          ? t(locale, "Attivo", "Active")
                          : t(locale, "Manutenzione", "Maintenance")
                      }
                    />
                  </div>

                  {nextDeparture ? (
                    <p className="text-xs text-[var(--muted)]">
                      {t(
                        locale,
                        "Prossima partenza programmata:",
                        "Next scheduled departure:",
                      )}{" "}
                      <span className="font-medium text-[var(--foreground)]">
                        {format(parseISO(nextDeparture.moveOut), "d MMM yyyy", {
                          locale: dateLocale,
                        })}
                      </span>
                      {" · "}
                      <Link
                        href={`/manage/residents?id=${nextDeparture.id}`}
                        className="text-[var(--foreground)] underline-offset-2 hover:underline"
                      >
                        {t(
                          locale,
                          "Rivedi date contratto",
                          "Review contract dates",
                        )}
                      </Link>
                    </p>
                  ) : null}

                  {onViewCalendar ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8"
                      onClick={onViewCalendar}
                    >
                      {t(locale, "Vedi calendario", "View calendar")}
                    </Button>
                  ) : null}

                  {openMaintenance.length > 0 ? (
                    <p className="text-xs text-[var(--muted)]">
                      {t(locale, "Manutenzioni aperte:", "Open maintenance:")}{" "}
                      <button
                        type="button"
                        className="font-medium text-[var(--foreground)] underline-offset-2 hover:underline"
                        onClick={() => {
                          setTabApartmentId(item.apartment.id);
                          setTab("maintenance");
                        }}
                      >
                        {openMaintenance.length}
                      </button>
                    </p>
                  ) : null}
                </div>
              </div>

              {/* Rooms & residents */}
              <section className="border-t border-[var(--border)] pt-4">
                <div className="mb-2 flex items-baseline justify-between gap-3">
                  <h3 className="text-sm font-semibold text-[var(--foreground)]">
                    {t(locale, "Stanze e residenti", "Rooms & residents")}
                  </h3>
                  <p className="text-xs text-[var(--muted)]">
                    {item.rooms.length}{" "}
                    {t(locale, "stanze", "rooms")}
                    {" · "}
                    {item.total} {t(locale, "posti", "beds")}
                  </p>
                </div>

                <div className="hidden md:block">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[var(--border)] text-[11px] text-[var(--muted)]">
                        <th className="pb-2 pr-3 font-medium">
                          {t(locale, "Stanza", "Room")}
                        </th>
                        <th className="pb-2 pr-3 font-medium">
                          {t(locale, "Stato", "Status")}
                        </th>
                        <th className="pb-2 pr-3 font-medium">
                          {t(locale, "Residente", "Resident")}
                        </th>
                        <th className="pb-2 pr-3 font-medium">
                          {t(locale, "Fine contratto", "Contract end")}
                        </th>
                        <th className="pb-2 pr-3 font-medium">
                          {t(locale, "Affitto", "Rent")}
                        </th>
                        <th className="pb-2 w-8">
                          <span className="sr-only">
                            {t(locale, "Apri", "Open")}
                          </span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {item.rooms.map((block) =>
                        block.beds.map((row, bedIdx) => (
                          <RoomTableRow
                            key={row.bed.id}
                            locale={locale}
                            dateLocale={dateLocale}
                            block={block}
                            row={row}
                            showRoomMeta={bedIdx === 0}
                            twinGrouped={block.beds.length > 1}
                            asOf={asOf}
                            onOpenBed={onOpenBed}
                          />
                        )),
                      )}
                    </tbody>
                  </table>
                </div>

                <ul className="space-y-2 md:hidden">
                  {item.rooms.map((block) =>
                    block.beds.map((row) => (
                      <MobileRoomRow
                        key={row.bed.id}
                        locale={locale}
                        dateLocale={dateLocale}
                        block={block}
                        row={row}
                        asOf={asOf}
                        onOpenBed={onOpenBed}
                      />
                    )),
                  )}
                </ul>
              </section>
            </div>
          ) : null}

          {activeTab === "contracts" && showContractsTab ? (
            <ContractsPanel
              locale={locale}
              dateLocale={dateLocale}
              contracts={contracts}
              state={state}
              asOf={asOf}
            />
          ) : null}

          {activeTab === "maintenance" && showMaintenanceTab ? (
            <MaintenancePanel
              locale={locale}
              dateLocale={dateLocale}
              requests={openMaintenance}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}

function MetaCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-[var(--surface-muted)] px-3 py-2.5">
      <p className="text-[11px] text-[var(--muted)]">{label}</p>
      <p className="mt-0.5 text-xs font-semibold text-[var(--foreground)]">
        {value}
      </p>
    </div>
  );
}

function RoomTableRow({
  locale,
  dateLocale,
  block,
  row,
  showRoomMeta,
  twinGrouped,
  asOf,
  onOpenBed,
}: {
  locale: Locale;
  dateLocale: typeof it;
  block: RoomBlock;
  row: BedRow;
  showRoomMeta: boolean;
  twinGrouped: boolean;
  asOf: Date;
  onOpenBed: (bedId: string) => void;
}) {
  const { bed, status, resident, activeReservation } = row;
  const expired = resident ? contractExpired(resident, asOf) : false;
  const roomLabel =
    twinGrouped && !showRoomMeta
      ? bed.code
      : twinGrouped
        ? `${block.room.code} · ${bed.code}`
        : block.room.code;

  return (
    <tr
      className="group cursor-pointer border-b border-[var(--border)]/80 last:border-0 hover:bg-[var(--surface-muted)]/60"
      onClick={() => onOpenBed(bed.id)}
    >
      <td className="py-3 pr-3 align-middle">
        <span className="font-mono text-xs font-medium text-[var(--foreground)]">
          {roomLabel}
        </span>
      </td>
      <td className="py-3 pr-3 align-middle">
        <StatusDotLabel locale={locale} status={status} />
        {expired ? (
          <span className="ml-1.5 inline-block">
            <StatusBadge value="expired" />
          </span>
        ) : null}
      </td>
      <td className="py-3 pr-3 align-middle" onClick={(e) => e.stopPropagation()}>
        {resident && !expired ? (
          <Link
            href={`/manage/residents?id=${resident.id}`}
            className="inline-flex max-w-[200px] items-center gap-2 hover:text-[var(--accent)]"
          >
            <PersonAvatar
              firstName={resident.firstName}
              lastName={resident.lastName}
              className="h-7 w-7"
              textClassName="text-[10px]"
            />
            <span className="truncate text-xs font-medium">
              {resident.firstName} {resident.lastName}
            </span>
          </Link>
        ) : activeReservation ? (
          <span className="text-xs text-[var(--muted)]">
            {t(locale, "Prenotazione", "Reservation")}
          </span>
        ) : (
          <span className="text-xs text-[var(--muted)]">
            {t(locale, "Disponibile", "Available")}
          </span>
        )}
      </td>
      <td className="py-3 pr-3 align-middle tabular-nums text-xs text-[var(--muted)]">
        {resident ? (
          <span className={cn(expired && "text-[var(--danger)]")}>
            {format(parseISO(resident.moveOut), "d MMM yyyy", {
              locale: dateLocale,
            })}
            {!expired &&
            differenceInCalendarDays(parseISO(resident.moveOut), asOf) <= 14
              ? ` · ${t(locale, "imminente", "soon")}`
              : ""}
          </span>
        ) : (
          "—"
        )}
      </td>
      <td className="py-3 pr-3 align-middle tabular-nums text-xs text-[var(--foreground)]">
        {showRoomMeta || !twinGrouped
          ? `${formatEuro(block.room.monthlyRent, locale)}${t(locale, "/mese", "/mo")}`
          : "—"}
      </td>
      <td className="py-3 align-middle text-right text-[var(--muted)]">
        <ChevronRight className="ml-auto h-4 w-4 opacity-60 group-hover:opacity-100" />
      </td>
    </tr>
  );
}

function MobileRoomRow({
  locale,
  dateLocale,
  block,
  row,
  asOf,
  onOpenBed,
}: {
  locale: Locale;
  dateLocale: typeof it;
  block: RoomBlock;
  row: BedRow;
  asOf: Date;
  onOpenBed: (bedId: string) => void;
}) {
  const { bed, status, resident, activeReservation } = row;
  const expired = resident ? contractExpired(resident, asOf) : false;
  const twin = block.beds.length > 1;

  return (
    <li>
      <button
        type="button"
        onClick={() => onOpenBed(bed.id)}
        className="flex w-full min-h-11 items-center gap-3 rounded-md border border-[var(--border)] px-3 py-2.5 text-left"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-medium">
              {twin ? `${block.room.code} · ${bed.code}` : block.room.code}
            </span>
            <StatusDotLabel locale={locale} status={status} />
          </div>
          {resident && !expired ? (
            <p className="mt-1.5 flex items-center gap-2 text-xs">
              <PersonAvatar
                firstName={resident.firstName}
                lastName={resident.lastName}
                className="h-6 w-6"
                textClassName="text-[9px]"
              />
              <span className="truncate font-medium">
                {resident.firstName} {resident.lastName}
              </span>
              <span className="text-[var(--muted)]">
                {format(parseISO(resident.moveOut), "d MMM yyyy", {
                  locale: dateLocale,
                })}
              </span>
            </p>
          ) : (
            <p className="mt-1 text-xs text-[var(--muted)]">
              {expired
                ? t(locale, "Contratto scaduto", "Contract expired")
                : activeReservation
                  ? t(locale, "Prenotazione", "Reservation")
                  : t(locale, "Disponibile", "Available")}
              {" · "}
              {formatEuro(block.room.monthlyRent, locale)}
              {t(locale, "/mese", "/mo")}
            </p>
          )}
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-[var(--muted)]" />
      </button>
    </li>
  );
}

function ContractsPanel({
  locale,
  dateLocale,
  contracts,
  state,
  asOf,
}: {
  locale: Locale;
  dateLocale: typeof it;
  contracts: Contract[];
  state: ResidenceState;
  asOf: Date;
}) {
  return (
    <ul className="space-y-2">
      {contracts.map((c) => {
        const resident = c.residentId
          ? state.residents.find((r) => r.id === c.residentId)
          : undefined;
        const expired = isBefore(parseISO(c.endDate), startOfDay(asOf));
        return (
          <li
            key={c.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border)] px-3 py-2.5 text-xs"
          >
            <div className="min-w-0">
              <p className="font-medium text-[var(--foreground)]">
                {resident
                  ? `${resident.firstName} ${resident.lastName}`
                  : c.id}
              </p>
              <p className="mt-0.5 text-[var(--muted)]">
                {format(parseISO(c.startDate), "d MMM yyyy", {
                  locale: dateLocale,
                })}
                {" → "}
                {format(parseISO(c.endDate), "d MMM yyyy", {
                  locale: dateLocale,
                })}
                {" · "}
                {formatEuro(c.monthlyRent, locale)}
                {t(locale, "/mese", "/mo")}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge value={expired ? "expired" : c.status} />
              {resident ? (
                <Link
                  href={`/manage/residents?id=${resident.id}`}
                  className="text-[var(--accent)] hover:underline"
                >
                  {t(locale, "Profilo", "Profile")}
                </Link>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function MaintenancePanel({
  locale,
  dateLocale,
  requests,
}: {
  locale: Locale;
  dateLocale: typeof it;
  requests: MaintenanceRequest[];
}) {
  return (
    <ul className="space-y-2">
      {requests.map((m) => (
        <li
          key={m.id}
          className="rounded-md border border-[var(--border)] px-3 py-2.5 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-medium text-[var(--foreground)]">{m.title}</p>
            <StatusBadge value={m.status} />
          </div>
          <p className="mt-1 line-clamp-2 text-[var(--muted)]">{m.description}</p>
          <p className="mt-1.5 text-[11px] text-[var(--muted)]">
            {format(parseISO(m.updatedAt), "d MMM yyyy", { locale: dateLocale })}
            {m.priority ? ` · ${m.priority}` : ""}
            {" · "}
            <Link
              href="/manage/operations"
              className="text-[var(--accent)] hover:underline"
            >
              {t(locale, "Operazioni", "Operations")}
            </Link>
          </p>
        </li>
      ))}
    </ul>
  );
}
