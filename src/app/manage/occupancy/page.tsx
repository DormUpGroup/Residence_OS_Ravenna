"use client";

import { useCallback, useMemo, useState } from "react";
import {
  addMonths,
  differenceInCalendarDays,
  format,
  getDaysInMonth,
  isBefore,
  parseISO,
  startOfDay,
  startOfMonth,
  subMonths,
} from "date-fns";
import { enUS, it } from "date-fns/locale";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { RoomTypeGallery } from "@/components/media/room-type-media";
import { PageHeader } from "@/components/manage/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Drawer } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  findAvailableBeds,
  getBedContext,
  isBedOccupiedOnDate,
  nextDays,
  selectOverviewMetrics,
} from "@/lib/selectors";
import type { Bed, Locale, Reservation, ResidenceState, RoomType } from "@/lib/types";
import { cn, formatEuro } from "@/lib/utils";
import { useResidenceStore } from "@/store/use-residence-store";

const DEMO_TODAY = startOfDay(new Date("2025-11-25"));

type DayStatus = ReturnType<typeof isBedOccupiedOnDate>;

const CELL_CLASS: Record<DayStatus, string> = {
  occupied: "bg-[var(--accent)]",
  reserved: "bg-[var(--warning)]",
  pending: "bg-[var(--warning-soft)] ring-1 ring-[var(--warning)]/40",
  available: "bg-[var(--surface-muted)]",
  maintenance: "bg-[var(--danger)]",
};

const selectClass =
  "flex h-9 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--foreground)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]";

function t(locale: Locale, itText: string, enText: string) {
  return locale === "it" ? itText : enText;
}

function dayStatusLabel(locale: Locale, status: DayStatus) {
  const map: Record<DayStatus, { it: string; en: string }> = {
    occupied: { it: "Occupato", en: "Occupied" },
    reserved: { it: "Prenotato", en: "Reserved" },
    pending: { it: "In attesa", en: "Pending" },
    available: { it: "Libero", en: "Available" },
    maintenance: { it: "Manutenzione", en: "Maintenance" },
  };
  return map[status][locale];
}

function reservationLabel(locale: Locale, r: Reservation, state: ResidenceState) {
  const person =
    (r.residentId && state.residents.find((x) => x.id === r.residentId)) ||
    (r.applicantId && state.applicants.find((x) => x.id === r.applicantId));
  const name = person ? `${person.firstName} ${person.lastName}` : r.id;
  return `${name} · ${format(parseISO(r.startDate), "d MMM yyyy")} → ${format(parseISO(r.endDate), "d MMM yyyy")}`;
}

function bedSearchMatch(
  state: ResidenceState,
  bed: Bed,
  query: string,
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const ctx = getBedContext(state, bed.id);
  if (!ctx) return false;
  const parts = [
    ctx.apartment?.code,
    ctx.apartment?.label,
    ctx.room?.code,
    ctx.bed.code,
    ctx.resident?.firstName,
    ctx.resident?.lastName,
    ctx.resident?.email,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  const byBed = state.residents.find(
    (r) => r.bedId === bed.id && r.status !== "alumni",
  );
  const extra = byBed
    ? `${byBed.firstName} ${byBed.lastName}`.toLowerCase()
    : "";
  return `${parts} ${extra}`.includes(q);
}

function BedDrawer({
  bedId,
  open,
  onClose,
  locale,
}: {
  bedId: string | null;
  open: boolean;
  onClose: () => void;
  locale: Locale;
}) {
  const state = useResidenceStore();
  const createReservation = useResidenceStore((s) => s.createReservation);
  const ctx = bedId ? getBedContext(state, bedId) : null;
  const resident =
    ctx?.resident ??
    (bedId
      ? state.residents.find((r) => r.bedId === bedId && r.status !== "alumni")
      : undefined);

  const [form, setForm] = useState({
    startDate: "2026-02-01",
    endDate: "2026-06-30",
    status: "confirmed" as "pending" | "confirmed",
  });

  const title = ctx
    ? `${ctx.apartment?.code ?? "—"} · ${ctx.room?.code ?? "—"} · ${ctx.bed.code}`
  : "—";

  const handleCreate = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!bedId) return;
      if (form.endDate < form.startDate) {
        toast.error(t(locale, "Data fine non valida", "Invalid end date"));
        return;
      }
      const ok = createReservation({
        bedId,
        startDate: form.startDate,
        endDate: form.endDate,
        status: form.status,
      });
      if (!ok) {
        toast.error(
          t(
            locale,
            "Sovrapposizione con prenotazione esistente",
            "Overlaps with an existing reservation",
          ),
        );
        return;
      }
      toast.success(t(locale, "Prenotazione creata", "Reservation created"));
    },
    [bedId, createReservation, form, locale],
  );

  if (!open || !ctx) return null;

  const dateLocale = locale === "it" ? it : enUS;
  const sortedReservations = [...ctx.reservations].sort((a, b) =>
    a.startDate.localeCompare(b.startDate),
  );

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={title}
      description={t(
        locale,
        "Dettaglio posto e prenotazioni",
        "Bed detail and reservations",
      )}
      widthClass="w-full max-w-lg"
    >
      <div className="space-y-4">
        {ctx.room ? (
          <RoomTypeGallery key={ctx.room.type} roomType={ctx.room.type} locale={locale} />
        ) : null}
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge value={ctx.bed.status} />
          {ctx.room ? (
            <Badge variant="outline">
              {ctx.room.type === "single"
                ? t(locale, "Singola", "Single")
                : t(locale, "Doppia", "Twin")}
            </Badge>
          ) : null}
          {ctx.room ? (
            <span className="text-xs text-[var(--muted)]">
              {formatEuro(ctx.room.monthlyRent, locale)}
              {t(locale, "/mese", "/mo")}
            </span>
          ) : null}
        </div>

        {ctx.apartment ? (
          <p className="text-xs text-[var(--muted)]">
            {ctx.apartment.label} · {t(locale, "Piano", "Floor")} {ctx.apartment.floor}
          </p>
        ) : null}

        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
            {t(locale, "Residente attuale", "Current resident")}
          </h3>
          {resident ? (
            <div className="mt-2 rounded-md border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-sm">
              <div className="font-medium text-[var(--foreground)]">
                {resident.firstName} {resident.lastName}
              </div>
              <div className="mt-1 text-xs text-[var(--muted)]">{resident.email}</div>
              <ul className="mt-2 space-y-0.5 text-xs text-[var(--foreground)]">
                <li>
                  {t(locale, "Check-in", "Move-in")}:{" "}
                  {format(parseISO(resident.moveIn), "d MMM yyyy", { locale: dateLocale })}
                </li>
                <li>
                  {t(locale, "Check-out", "Move-out")}:{" "}
                  {format(parseISO(resident.moveOut), "d MMM yyyy", { locale: dateLocale })}
                </li>
              </ul>
            </div>
          ) : (
            <p className="mt-2 text-sm text-[var(--muted)]">
              {t(locale, "Nessun residente assegnato", "No resident assigned")}
            </p>
          )}
        </section>

        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
            {t(locale, "Prenotazioni", "Reservations")}
          </h3>
          {sortedReservations.length === 0 ? (
            <p className="mt-2 text-sm text-[var(--muted)]">
              {t(locale, "Nessuna prenotazione", "No reservations")}
            </p>
          ) : (
            <ul className="mt-2 space-y-2">
              {sortedReservations.map((r) => (
                <li
                  key={r.id}
                  className="rounded-md border border-[var(--border)] px-3 py-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge value={r.status} />
                    <span className="text-[var(--muted)]">
                      {format(parseISO(r.createdAt), "d MMM", { locale: dateLocale })}
                    </span>
                  </div>
                  <p className="mt-1 text-[var(--foreground)]">
                    {reservationLabel(locale, r, state)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="border-t border-[var(--border)] pt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
            {t(locale, "Nuova prenotazione", "New reservation")}
          </h3>
          <form onSubmit={handleCreate} className="mt-2 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1 text-xs">
                <span className="text-[var(--muted)]">{t(locale, "Inizio", "Start")}</span>
                <Input
                  type="date"
                  value={form.startDate}
                  onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[var(--muted)]">{t(locale, "Fine", "End")}</span>
                <Input
                  type="date"
                  value={form.endDate}
                  onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
                />
              </label>
            </div>
            <label className="block space-y-1 text-xs">
              <span className="text-[var(--muted)]">{t(locale, "Stato", "Status")}</span>
              <select
                className={selectClass}
                value={form.status}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    status: e.target.value as "pending" | "confirmed",
                  }))
                }
              >
                <option value="confirmed">{t(locale, "Confermata", "Confirmed")}</option>
                <option value="pending">{t(locale, "In attesa", "Pending")}</option>
              </select>
            </label>
            <Button type="submit" size="sm" className="w-full">
              {t(locale, "Crea prenotazione", "Create reservation")}
            </Button>
          </form>
        </section>
      </div>
    </Drawer>
  );
}

export default function OccupancyPage() {
  const state = useResidenceStore();
  const locale = useResidenceStore((s) => s.locale);
  const dateLocale = locale === "it" ? it : enUS;

  const [viewMonth, setViewMonth] = useState(() => startOfMonth(DEMO_TODAY));
  const [roomTypeFilter, setRoomTypeFilter] = useState<RoomType | "all">("all");
  const [search, setSearch] = useState("");
  const [availFrom, setAvailFrom] = useState("2026-02-01");
  const [availTo, setAvailTo] = useState("2026-06-30");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [collapsedApts, setCollapsedApts] = useState<Set<string>>(() => new Set());
  const [selectedBedId, setSelectedBedId] = useState<string | null>(null);

  const dayCount = Math.min(42, Math.max(30, getDaysInMonth(viewMonth)));
  const visibleDays = useMemo(
    () => nextDays(startOfMonth(viewMonth), dayCount),
    [viewMonth, dayCount],
  );

  const metrics = useMemo(() => selectOverviewMetrics(state), [state]);

  const availableBedIds = useMemo(() => {
    if (!availFrom || !availTo || availTo < availFrom) return null;
    const beds = findAvailableBeds(state, {
      startDate: availFrom,
      endDate: availTo,
      roomType: roomTypeFilter === "all" ? undefined : roomTypeFilter,
    });
    return new Set(beds.map((b) => b.id));
  }, [state, availFrom, availTo, roomTypeFilter]);

  const hierarchy = useMemo(() => {
    const apartments = [...state.apartments].sort((a, b) => a.code.localeCompare(b.code));
    return apartments.map((apartment) => {
      const rooms = state.rooms
        .filter((r) => r.apartmentId === apartment.id)
        .filter((r) => roomTypeFilter === "all" || r.type === roomTypeFilter)
        .sort((a, b) => a.code.localeCompare(b.code));
      const roomBlocks = rooms.map((room) => {
        const beds = state.beds
          .filter((b) => b.roomId === room.id)
          .filter((b) => bedSearchMatch(state, b, search))
          .filter((b) => {
            if (!onlyAvailable || !availableBedIds) return true;
            return availableBedIds.has(b.id);
          })
          .sort((a, b) => a.code.localeCompare(b.code));
        return { room, beds };
      });
      const bedCount = roomBlocks.reduce((s, rb) => s + rb.beds.length, 0);
      return { apartment, roomBlocks, bedCount };
    }).filter((a) => a.bedCount > 0);
  }, [state, roomTypeFilter, search, onlyAvailable, availableBedIds]);

  const toggleApt = (id: string) => {
    setCollapsedApts((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const expandAll = () => setCollapsedApts(new Set());
  const collapseAll = () =>
    setCollapsedApts(new Set(state.apartments.map((a) => a.id)));

  const monthLabel = format(viewMonth, "MMMM yyyy", { locale: dateLocale });

  const arrivals = useMemo(() => {
    const items: Array<{
      key: string;
      date: string;
      label: string;
      sub: string;
      bedId?: string;
    }> = [];

    for (const r of metrics.arrivalList) {
      const ctx = getBedContext(state, r.bedId);
      const person =
        (r.residentId && state.residents.find((x) => x.id === r.residentId)) ||
        (r.applicantId && state.applicants.find((x) => x.id === r.applicantId));
      const name = person ? `${person.firstName} ${person.lastName}` : r.id;
      items.push({
        key: `rsv-${r.id}`,
        date: r.startDate,
        label: name,
        sub: ctx
          ? `${ctx.apartment?.code} · ${ctx.room?.code} · ${ctx.bed.code}`
          : r.bedId,
        bedId: r.bedId,
      });
    }

    for (const res of state.residents) {
      if (res.status === "alumni") continue;
      const start = parseISO(res.moveIn);
      if (
        !isBefore(start, DEMO_TODAY) &&
        differenceInCalendarDays(start, DEMO_TODAY) <= 45
      ) {
        const ctx = getBedContext(state, res.bedId);
        if (!items.some((i) => i.key === `res-in-${res.id}`)) {
          items.push({
            key: `res-in-${res.id}`,
            date: res.moveIn,
            label: `${res.firstName} ${res.lastName}`,
            sub: ctx
              ? `${ctx.apartment?.code} · ${ctx.room?.code} · ${ctx.bed.code}`
              : res.bedId,
            bedId: res.bedId,
          });
        }
      }
    }

    return items.sort((a, b) => a.date.localeCompare(b.date)).slice(0, 12);
  }, [metrics.arrivalList, state]);

  const departures = useMemo(() => {
    return metrics.departureList
      .map((res) => {
        const ctx = getBedContext(state, res.bedId);
        return {
          key: res.id,
          date: res.moveOut,
          label: `${res.firstName} ${res.lastName}`,
          sub: ctx
            ? `${ctx.apartment?.code} · ${ctx.room?.code} · ${ctx.bed.code}`
            : res.bedId,
          bedId: res.bedId,
        };
      })
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 12);
  }, [metrics.departureList, state]);

  const cellW = "w-[7px] min-w-[7px]";

  return (
    <>
      <PageHeader
        title={t(locale, "Occupazione e disponibilità", "Occupancy & availability")}
        description={t(
          locale,
          `${state.property.apartments} appartamenti · ${state.property.rooms} stanze · ${state.property.beds} posti — timeline da store condiviso`,
          `${state.property.apartments} apartments · ${state.property.rooms} rooms · ${state.property.beds} beds — timeline from shared store`,
        )}
        crumbs={[
          { label: "Residence OS", href: "/" },
          { label: t(locale, "Gestione", "Manage"), href: "/manage" },
          { label: t(locale, "Occupazione", "Occupancy") },
        ]}
        actions={
          <Badge variant="secondary">
            {metrics.occupied}/{metrics.totalBeds} · {metrics.occupancyRate}%
          </Badge>
        }
      />

      <div className="space-y-4 p-4 md:p-6">
        <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
          <Card className="min-w-0 overflow-hidden">
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-2">
              <CardTitle className="text-sm capitalize">{monthLabel}</CardTitle>
              <div className="flex flex-wrap items-center gap-1">
                <Button
                  size="icon"
                  variant="outline"
                  aria-label={t(locale, "Mese precedente", "Previous month")}
                  onClick={() => setViewMonth((m) => subMonths(m, 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setViewMonth(startOfMonth(DEMO_TODAY))}
                >
                  {t(locale, "Oggi", "Today")}
                </Button>
                <Button
                  size="icon"
                  variant="outline"
                  aria-label={t(locale, "Mese successivo", "Next month")}
                  onClick={() => setViewMonth((m) => addMonths(m, 1))}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
                <Button size="sm" variant="outline" onClick={expandAll}>
                  <ChevronsUpDown className="mr-1 h-3.5 w-3.5" />
                  {t(locale, "Espandi", "Expand")}
                </Button>
                <Button size="sm" variant="ghost" onClick={collapseAll}>
                  {t(locale, "Comprimi", "Collapse")}
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <div className="min-w-max">
                  <div className="sticky top-0 z-[1] flex border-b border-[var(--border)] bg-[var(--surface)] pl-[220px]">
                    {visibleDays.map((day) => (
                      <div
                        key={day.toISOString()}
                        className={cn(
                          "flex flex-col items-center border-r border-[var(--border)]/50 py-1",
                          cellW,
                        )}
                        title={format(day, "PPP", { locale: dateLocale })}
                      >
                        <span className="text-[8px] text-[var(--muted)]">
                          {format(day, "d", { locale: dateLocale })}
                        </span>
                      </div>
                    ))}
                  </div>

                  {hierarchy.map(({ apartment, roomBlocks, bedCount }) => {
                    const collapsed = collapsedApts.has(apartment.id);
                    return (
                      <div key={apartment.id} className="border-b border-[var(--border)]">
                        <button
                          type="button"
                          className="flex w-full items-center gap-2 bg-[var(--surface-muted)] px-3 py-2 text-left text-xs font-semibold text-[var(--foreground)] hover:bg-[var(--surface-muted)]/80"
                          onClick={() => toggleApt(apartment.id)}
                        >
                          <ChevronDown
                            className={cn(
                              "h-4 w-4 shrink-0 transition-transform",
                              collapsed && "-rotate-90",
                            )}
                          />
                          {apartment.code} — {apartment.label}
                          <Badge variant="outline" className="ml-auto text-[10px]">
                            {bedCount} {t(locale, "posti", "beds")}
                          </Badge>
                        </button>

                        {!collapsed
                          ? roomBlocks.map(({ room, beds }) =>
                              beds.length === 0 ? null : (
                                <div key={room.id}>
                                  <div className="flex items-center pl-6 pr-3 py-1 text-[10px] font-medium text-[var(--muted)]">
                                    <span className="w-[196px] shrink-0">
                                      {room.code} ·{" "}
                                      {room.type === "single"
                                        ? t(locale, "Singola", "Single")
                                        : t(locale, "Doppia", "Twin")}
                                    </span>
                                  </div>
                                  {beds.map((bed) => {
                                    const highlight =
                                      availableBedIds?.has(bed.id) ?? false;
                                    return (
                                      <div
                                        key={bed.id}
                                        className={cn(
                                          "flex items-stretch border-t border-[var(--border)]/60",
                                          highlight && "bg-[var(--accent-soft)]/30",
                                        )}
                                      >
                                        <button
                                          type="button"
                                          onClick={() => setSelectedBedId(bed.id)}
                                          className="flex w-[220px] shrink-0 items-center gap-2 px-3 py-1.5 text-left text-[11px] hover:bg-[var(--surface-muted)]"
                                        >
                                          <span className="font-medium text-[var(--foreground)]">
                                            {bed.code}
                                          </span>
                                          <StatusBadge value={bed.status} />
                                        </button>
                                        <div className="flex">
                                          {visibleDays.map((day) => {
                                            const status = isBedOccupiedOnDate(
                                              state,
                                              bed,
                                              day,
                                            );
                                            return (
                                              <div
                                                key={day.toISOString()}
                                                className={cn(
                                                  "h-7 border-r border-[var(--border)]/30",
                                                  cellW,
                                                  CELL_CLASS[status],
                                                )}
                                                title={`${bed.code} · ${format(day, "d MMM", { locale: dateLocale })} · ${dayStatusLabel(locale, status)}`}
                                              />
                                            );
                                          })}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              ),
                            )
                          : null}
                      </div>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">
                  {t(locale, "Filtri", "Filters")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-[var(--muted)]" />
                  <Input
                    className="pl-9"
                    placeholder={t(
                      locale,
                      "Cerca appartamento, stanza, residente…",
                      "Search apartment, room, resident…",
                    )}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>

                <label className="block space-y-1 text-xs">
                  <span className="text-[var(--muted)]">
                    {t(locale, "Tipo stanza", "Room type")}
                  </span>
                  <select
                    className={selectClass}
                    value={roomTypeFilter}
                    onChange={(e) =>
                      setRoomTypeFilter(e.target.value as RoomType | "all")
                    }
                  >
                    <option value="all">{t(locale, "Tutte", "All")}</option>
                    <option value="single">{t(locale, "Singola", "Single")}</option>
                    <option value="twin">{t(locale, "Doppia", "Twin")}</option>
                  </select>
                </label>

                <div className="border-t border-[var(--border)] pt-3">
                  <p className="text-xs font-medium text-[var(--foreground)]">
                    {t(locale, "Disponibilità per periodo", "Availability by date range")}
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <label className="space-y-1 text-xs">
                      <span className="text-[var(--muted)]">{t(locale, "Da", "From")}</span>
                      <Input
                        type="date"
                        value={availFrom}
                        onChange={(e) => setAvailFrom(e.target.value)}
                      />
                    </label>
                    <label className="space-y-1 text-xs">
                      <span className="text-[var(--muted)]">{t(locale, "A", "To")}</span>
                      <Input
                        type="date"
                        value={availTo}
                        onChange={(e) => setAvailTo(e.target.value)}
                      />
                    </label>
                  </div>
                  {availableBedIds ? (
                    <p className="mt-2 text-xs text-[var(--muted)]">
                      {t(locale, "Posti liberi nel periodo", "Beds free in range")}:{" "}
                      <span className="font-medium text-[var(--foreground)]">
                        {availableBedIds.size}
                      </span>
                    </p>
                  ) : null}
                  <label className="mt-2 flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={onlyAvailable}
                      onChange={(e) => setOnlyAvailable(e.target.checked)}
                      className="rounded border-[var(--border)]"
                    />
                    {t(locale, "Mostra solo disponibili", "Show only available")}
                  </label>
                </div>

                <div className="flex flex-wrap gap-2 border-t border-[var(--border)] pt-3">
                  {(
                    ["occupied", "reserved", "pending", "available", "maintenance"] as const
                  ).map((key) => (
                    <span
                      key={key}
                      className="inline-flex items-center gap-1.5 text-[10px] text-[var(--muted)]"
                    >
                      <span className={cn("h-2.5 w-2.5 rounded-sm", CELL_CLASS[key])} />
                      {dayStatusLabel(locale, key)}
                    </span>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">
                  {t(locale, "Arrivi imminenti", "Upcoming arrivals")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="max-h-48">
                  <ul className="space-y-2 text-xs">
                    {arrivals.length === 0 ? (
                      <li className="text-[var(--muted)]">
                        {t(locale, "Nessun arrivo", "No arrivals")}
                      </li>
                    ) : (
                      arrivals.map((row) => (
                        <li key={row.key}>
                          <button
                            type="button"
                            className="w-full rounded-md border border-[var(--border)] px-2 py-1.5 text-left hover:bg-[var(--surface-muted)]"
                            onClick={() => row.bedId && setSelectedBedId(row.bedId)}
                          >
                            <div className="font-medium text-[var(--foreground)]">
                              {row.label}
                            </div>
                            <div className="text-[var(--muted)]">
                              {format(parseISO(row.date), "d MMM yyyy", {
                                locale: dateLocale,
                              })}{" "}
                              · {row.sub}
                            </div>
                          </button>
                        </li>
                      ))
                    )}
                  </ul>
                </ScrollArea>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">
                  {t(locale, "Partenze imminenti", "Upcoming departures")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="max-h-48">
                  <ul className="space-y-2 text-xs">
                    {departures.length === 0 ? (
                      <li className="text-[var(--muted)]">
                        {t(locale, "Nessuna partenza", "No departures")}
                      </li>
                    ) : (
                      departures.map((row) => (
                        <li key={row.key}>
                          <button
                            type="button"
                            className="w-full rounded-md border border-[var(--border)] px-2 py-1.5 text-left hover:bg-[var(--surface-muted)]"
                            onClick={() => setSelectedBedId(row.bedId)}
                          >
                            <div className="font-medium text-[var(--foreground)]">
                              {row.label}
                            </div>
                            <div className="text-[var(--muted)]">
                              {format(parseISO(row.date), "d MMM yyyy", {
                                locale: dateLocale,
                              })}{" "}
                              · {row.sub}
                            </div>
                          </button>
                        </li>
                      ))
                    )}
                  </ul>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <BedDrawer
        bedId={selectedBedId}
        open={selectedBedId !== null}
        onClose={() => setSelectedBedId(null)}
        locale={locale}
      />
    </>
  );
}