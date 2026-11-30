"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  differenceInCalendarDays,
  format,
  isBefore,
  parseISO,
  startOfDay,
} from "date-fns";
import { enUS, it } from "date-fns/locale";
import {
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { ApartmentDetailModal } from "@/components/manage/occupancy/apartment-detail";
import { ApartmentMap, OccupancyLegend } from "@/components/manage/occupancy/apartment-map";
import { BedDrawer } from "@/components/manage/occupancy/bed-drawer";
import { OccupancyTimeline } from "@/components/manage/occupancy/occupancy-timeline";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { bedDayStatusLabel } from "@/lib/occupancy-labels";
import {
  buildTimelineGeometry,
  DEFAULT_YEAR_ORIGIN_MONTH,
  formatPeriodLabel,
  shiftSelectedDate,
  type TimelineMode,
} from "@/lib/occupancy-timeline";
import {
  apartmentMapKind,
  apartmentMapSnapshot,
  findAvailableBeds,
  getBedContext,
  isBedOccupiedOnDate,
  occupancyMetricsOnDate,
  type BedDayStatus,
} from "@/lib/selectors";
import type { Bed, Locale, RoomType } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useResidenceStore } from "@/store/use-residence-store";
import { DEMO_TODAY, DEMO_TODAY_ISO } from "@/lib/demo-clock";


const control =
  "flex h-7 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 text-[11px] text-[var(--foreground)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]";

function t(locale: Locale, itText: string, enText: string) {
  return locale === "it" ? itText : enText;
}

function bedSearchMatch(
  state: ReturnType<typeof useResidenceStore.getState>,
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

export default function OccupancyPage() {
  return (
    <Suspense fallback={null}>
      <OccupancyView />
    </Suspense>
  );
}

function OccupancyView() {
  const state = useResidenceStore();
  const focusParam = useSearchParams().get("apartment");
  const [focusApartmentId, setFocusApartmentId] = useState<string | null>(focusParam);
  const locale = useResidenceStore((s) => s.locale);
  const dateLocale = locale === "it" ? it : enUS;

  const [viewMode, setViewMode] = useState<"map" | "timeline">("timeline");
  const [asOfDate, setAsOfDate] = useState(DEMO_TODAY_ISO);
  const [selectedDate, setSelectedDate] = useState(() => DEMO_TODAY);
  const [mode, setMode] = useState<TimelineMode>("month");
  const [yearOriginMonth, setYearOriginMonth] = useState(
    DEFAULT_YEAR_ORIGIN_MONTH,
  );
  const [roomTypeFilter, setRoomTypeFilter] = useState<RoomType | "all">("all");
  const [aptKindFilter, setAptKindFilter] = useState<"all" | "type1" | "type2">(
    "all",
  );
  const [floorFilter, setFloorFilter] = useState<"all" | "1" | "2" | "3">("all");
  const [statusFilter, setStatusFilter] = useState<BedDayStatus | "all">("all");
  const [search, setSearch] = useState("");
  const [availFrom, setAvailFrom] = useState(DEMO_TODAY_ISO);
  const [availTo, setAvailTo] = useState("2027-06-30");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [collapsedApts, setCollapsedApts] = useState<Set<string>>(
    () => new Set(),
  );
  const [selectedBedId, setSelectedBedId] = useState<string | null>(null);
  const [selectedApartmentId, setSelectedApartmentId] = useState<string | null>(
    null,
  );
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [movementsOpen, setMovementsOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [periodPickerOpen, setPeriodPickerOpen] = useState(false);
  const filtersRef = useRef<HTMLDivElement>(null);
  const movementsRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);
  const periodRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const asOf = useMemo(() => startOfDay(parseISO(asOfDate)), [asOfDate]);

  useEffect(() => {
    if (!filtersOpen && !movementsOpen && !moreOpen && !periodPickerOpen) return;
    const onDoc = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        filtersOpen &&
        filtersRef.current &&
        !filtersRef.current.contains(target)
      ) {
        setFiltersOpen(false);
      }
      if (
        movementsOpen &&
        movementsRef.current &&
        !movementsRef.current.contains(target)
      ) {
        setMovementsOpen(false);
      }
      if (moreOpen && moreRef.current && !moreRef.current.contains(target)) {
        setMoreOpen(false);
      }
      if (
        periodPickerOpen &&
        periodRef.current &&
        !periodRef.current.contains(target)
      ) {
        setPeriodPickerOpen(false);
      }
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [filtersOpen, movementsOpen, moreOpen, periodPickerOpen]);

  const mapMetrics = useMemo(
    () => occupancyMetricsOnDate(state, asOf),
    [state, asOf],
  );

  const activeFilterCount = useMemo(() => {
    let n = 0;
    if (asOfDate !== DEMO_TODAY_ISO) n += 1;
    if (aptKindFilter !== "all") n += 1;
    if (roomTypeFilter !== "all") n += 1;
    if (statusFilter !== "all") n += 1;
    if (floorFilter !== "all") n += 1;
    if (onlyAvailable) n += 1;
    if (availFrom !== DEMO_TODAY_ISO || availTo !== "2027-06-30") n += 1;
    return n;
  }, [
    asOfDate,
    aptKindFilter,
    roomTypeFilter,
    statusFilter,
    floorFilter,
    onlyAvailable,
    availFrom,
    availTo,
  ]);

  const mapItems = useMemo(() => {
    let items = apartmentMapSnapshot(state, asOf);
    if (aptKindFilter !== "all") {
      items = items.filter((i) => i.kind === aptKindFilter);
    }
    if (floorFilter !== "all") {
      const floor = Number(floorFilter);
      items = items.filter((i) => i.apartment.floor === floor);
    }
    if (roomTypeFilter !== "all") {
      items = items
        .map((item) => ({
          ...item,
          rooms: item.rooms.filter((r) => r.room.type === roomTypeFilter),
        }))
        .map((item) => {
          const beds = item.rooms.flatMap((r) => r.beds);
          return {
            ...item,
            beds,
            total: beds.length,
            occupied: beds.filter(
              (b) => b.status === "occupied" || b.status === "departing",
            ).length,
          };
        })
        .filter((i) => i.total > 0);
    }
    if (statusFilter !== "all") {
      items = items.filter((item) =>
        item.beds.some((b) =>
          statusFilter === "reserved"
            ? b.status === "reserved" || b.status === "pending"
            : b.status === statusFilter,
        ),
      );
    }
    if (search.trim()) {
      items = items.filter((item) =>
        item.beds.some((b) => bedSearchMatch(state, b.bed, search)),
      );
    }
    return items;
  }, [
    state,
    asOf,
    aptKindFilter,
    floorFilter,
    roomTypeFilter,
    statusFilter,
    search,
  ]);

  const selectedApartment = useMemo(
    () =>
      mapItems.find((i) => i.apartment.id === selectedApartmentId) ??
      apartmentMapSnapshot(state, asOf).find(
        (i) => i.apartment.id === selectedApartmentId,
      ) ??
      null,
    [mapItems, selectedApartmentId, state, asOf],
  );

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
    const apartments = [...state.apartments]
      .filter((a) =>
        aptKindFilter === "all"
          ? true
          : apartmentMapKind(state, a.id) === aptKindFilter,
      )
      .filter((a) =>
        floorFilter === "all" ? true : a.floor === Number(floorFilter),
      )
      .sort((a, b) => a.code.localeCompare(b.code));

    return apartments
      .map((apartment) => {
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
            .filter((b) => {
              if (statusFilter === "all") return true;
              const st = isBedOccupiedOnDate(state, b, asOf);
              return statusFilter === "reserved"
                ? st === "reserved" || st === "pending"
                : st === statusFilter;
            })
            .sort((a, b) => a.code.localeCompare(b.code));
          return { room, beds };
        });
        const bedCount = roomBlocks.reduce((s, rb) => s + rb.beds.length, 0);
        return { apartment, roomBlocks, bedCount };
      })
      .filter((a) => a.bedCount > 0);
  }, [
    state,
    aptKindFilter,
    floorFilter,
    roomTypeFilter,
    search,
    onlyAvailable,
    availableBedIds,
    statusFilter,
    asOf,
  ]);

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

  const geometry = useMemo(
    () =>
      buildTimelineGeometry(selectedDate, mode, {
        yearOriginMonth,
        locale,
      }),
    [selectedDate, mode, yearOriginMonth, locale],
  );

  const rangeLabel = formatPeriodLabel(geometry, locale);

  const goToday = () => {
    setAsOfDate(DEMO_TODAY_ISO);
    setSelectedDate(DEMO_TODAY);
  };

  const goPrev = () => {
    setSelectedDate((d) => shiftSelectedDate(d, mode, -1));
  };

  const goNext = () => {
    setSelectedDate((d) => shiftSelectedDate(d, mode, 1));
  };

  const MODES: TimelineMode[] = ["day", "week", "month", "year"];

  const setModePreservingDate = (next: TimelineMode) => {
    setMode(next);
    // Keep selectedDate / asOf — only presentation changes
  };

  const cycleMode = (direction: 1 | -1) => {
    const idx = MODES.indexOf(mode);
    const next = MODES[(idx + direction + MODES.length) % MODES.length];
    setModePreservingDate(next);
  };

  const findABed = () => {
    setOnlyAvailable(true);
    setFiltersOpen(true);
    setViewMode("timeline");
    requestAnimationFrame(() => searchRef.current?.focus());
  };

  const clearFilters = () => {
    setAsOfDate(DEMO_TODAY_ISO);
    setAptKindFilter("all");
    setRoomTypeFilter("all");
    setStatusFilter("all");
    setFloorFilter("all");
    setYearOriginMonth(DEFAULT_YEAR_ORIGIN_MONTH);
    setAvailFrom(DEMO_TODAY_ISO);
    setAvailTo("2027-06-30");
    setOnlyAvailable(false);
  };

  const arrivals = useMemo(() => {
    const items: Array<{
      key: string;
      date: string;
      label: string;
      sub: string;
      bedId?: string;
    }> = [];

    for (const r of mapMetrics.arrivalList) {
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
          ? `${ctx.apartment?.code} · ${ctx.bed.code}`
          : r.bedId,
        bedId: r.bedId,
      });
    }

    for (const res of state.residents) {
      if (res.status === "alumni") continue;
      const start = parseISO(res.moveIn);
      if (
        !isBefore(start, asOf) &&
        differenceInCalendarDays(start, asOf) <= 45
      ) {
        const ctx = getBedContext(state, res.bedId);
        if (!items.some((i) => i.key === `res-in-${res.id}`)) {
          items.push({
            key: `res-in-${res.id}`,
            date: res.moveIn,
            label: `${res.firstName} ${res.lastName}`,
            sub: ctx
              ? `${ctx.apartment?.code} · ${ctx.bed.code}`
              : res.bedId,
            bedId: res.bedId,
          });
        }
      }
    }

    return items.sort((a, b) => a.date.localeCompare(b.date)).slice(0, 12);
  }, [mapMetrics.arrivalList, state, asOf]);

  const departures = useMemo(() => {
    return mapMetrics.departureList
      .map((res) => {
        const ctx = getBedContext(state, res.bedId);
        return {
          key: res.id,
          date: res.moveOut,
          label: `${res.firstName} ${res.lastName}`,
          sub: ctx
            ? `${ctx.apartment?.code} · ${ctx.bed.code}`
            : res.bedId,
          bedId: res.bedId,
        };
      })
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 12);
  }, [mapMetrics.departureList, state]);

  const summaryLine = t(
    locale,
    `${mapMetrics.available} disponibili · ${mapMetrics.occupied} occupati · ${mapMetrics.reserved} prenotato · ${mapMetrics.maintenance} fuori servizio`,
    `${mapMetrics.available} available · ${mapMetrics.occupied} occupied · ${mapMetrics.reserved} reserved · ${mapMetrics.maintenance} out of service`,
  );

  return (
    <>
      <div className="flex h-[calc(100dvh-3.5rem)] flex-col overflow-hidden">
        <div className="shrink-0 space-y-2 px-4 pb-2 pt-3 md:px-5">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h1 className="text-base font-semibold tracking-tight text-[var(--foreground)]">
              {t(locale, "Occupazione", "Occupancy")}
            </h1>
            <p className="text-xs tabular-nums text-[var(--muted)]">
              {summaryLine}
              <span className="mx-1.5 text-[var(--border)]">·</span>
              <span>
                {format(asOf, "d MMM yyyy", { locale: dateLocale })}
              </span>
            </p>
            <div className="ml-auto flex items-center gap-1 text-[11px]">
              <button
                type="button"
                className={cn(
                  "rounded px-2 py-0.5",
                  viewMode === "timeline"
                    ? "bg-[var(--surface-muted)] font-medium text-[var(--foreground)]"
                    : "text-[var(--muted)] hover:text-[var(--foreground)]",
                )}
                onClick={() => setViewMode("timeline")}
              >
                {t(locale, "Calendario", "Timeline")}
              </button>
              <span className="text-[var(--border)]">/</span>
              <button
                type="button"
                className={cn(
                  "rounded px-2 py-0.5",
                  viewMode === "map"
                    ? "bg-[var(--surface-muted)] font-medium text-[var(--foreground)]"
                    : "text-[var(--muted)] hover:text-[var(--foreground)]",
                )}
                onClick={() => setViewMode("map")}
              >
                {t(locale, "Mappa", "Map")}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex items-center gap-0.5">
              <Button
                size="icon"
                variant="outline"
                className="h-8 w-8"
                aria-label={t(locale, "Periodo precedente", "Previous period")}
                onClick={goPrev}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                size="icon"
                variant="outline"
                className="h-8 w-8"
                aria-label={t(locale, "Periodo successivo", "Next period")}
                onClick={goNext}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>

            <div className="relative" ref={periodRef}>
              <button
                type="button"
                className="h-8 min-w-[132px] rounded-md px-2 text-left text-sm font-medium capitalize text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
                onClick={() => setPeriodPickerOpen((o) => !o)}
                aria-expanded={periodPickerOpen}
              >
                {rangeLabel}
              </button>
              {periodPickerOpen ? (
                <div className="absolute left-0 top-full z-40 mt-1 w-[220px] rounded-md border border-[var(--border)] bg-[var(--surface)] p-2 shadow-md">
                  <label className="block space-y-1 text-xs">
                    <span className="text-[var(--muted)]">
                      {t(locale, "Vai alla data", "Go to date")}
                    </span>
                    <Input
                      type="date"
                      className="h-8"
                      value={format(selectedDate, "yyyy-MM-dd")}
                      onChange={(e) => {
                        if (!e.target.value) return;
                        const d = startOfDay(parseISO(e.target.value));
                        setSelectedDate(d);
                        setAsOfDate(e.target.value);
                        setPeriodPickerOpen(false);
                      }}
                    />
                  </label>
                </div>
              ) : null}
            </div>

            <Button
              size="sm"
              variant="outline"
              className="h-8"
              onClick={goToday}
            >
              {t(locale, "Oggi", "Today")}
            </Button>

            <div
              className="inline-flex h-8 items-center rounded-md border border-[var(--border)] bg-[var(--surface)] p-0.5"
              role="group"
              aria-label={t(locale, "Scala temporale", "Time scale")}
            >
              {(
                [
                  ["day", "Giorno", "Day"],
                  ["week", "Settimana", "Week"],
                  ["month", "Mese", "Month"],
                  ["year", "Anno", "Year"],
                ] as const
              ).map(([id, itLabel, enLabel]) => (
                <button
                  key={id}
                  type="button"
                  className={cn(
                    "h-7 rounded px-2 text-[11px] font-medium transition-colors",
                    mode === id
                      ? "bg-[var(--surface-muted)] text-[var(--foreground)]"
                      : "text-[var(--muted)] hover:text-[var(--foreground)]",
                  )}
                  aria-pressed={mode === id}
                  onClick={() => setModePreservingDate(id)}
                >
                  {t(locale, itLabel, enLabel)}
                </button>
              ))}
            </div>

            <div className="relative w-[148px] shrink-0">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[var(--muted)]" />
              <Input
                ref={searchRef}
                className="h-8 pl-8 text-xs"
                placeholder={t(locale, "Cerca…", "Search…")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="relative" ref={filtersRef}>
              <Button
                size="sm"
                variant="outline"
                className="h-8 gap-1.5"
                onClick={() => {
                  setMovementsOpen(false);
                  setFiltersOpen((o) => !o);
                }}
                aria-expanded={filtersOpen}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                {t(locale, "Filtri", "Filters")}
                {activeFilterCount > 0 ? (
                  <span className="rounded bg-[var(--surface-muted)] px-1.5 text-[10px] font-semibold tabular-nums">
                    {activeFilterCount}
                  </span>
                ) : null}
              </Button>
              {filtersOpen ? (
                <div className="absolute left-0 top-full z-40 mt-1 w-[260px] rounded-md border border-[var(--border)] bg-[var(--surface)] p-2.5 shadow-md">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-[var(--foreground)]">
                      {t(locale, "Filtri", "Filters")}
                    </span>
                    <button
                      type="button"
                      className="text-[11px] font-medium text-[var(--muted)] hover:text-[var(--foreground)] disabled:opacity-40"
                      disabled={activeFilterCount === 0}
                      onClick={clearFilters}
                    >
                      {t(locale, "Azzera filtri", "Clear filters")}
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    <label className="block space-y-0.5 text-[11px]">
                      <span className="text-[var(--muted)]">
                        {t(locale, "Data di riferimento", "Reference date")}
                      </span>
                      <Input
                        type="date"
                        value={asOfDate}
                        onChange={(e) =>
                          setAsOfDate(e.target.value || DEMO_TODAY_ISO)
                        }
                        className="h-7 text-[11px]"
                      />
                    </label>
                    <label className="block space-y-0.5 text-[11px]">
                      <span className="text-[var(--muted)]">
                        {t(locale, "Tipo appartamento", "Apartment type")}
                      </span>
                      <select
                        className={cn(control, "w-full")}
                        value={aptKindFilter}
                        onChange={(e) =>
                          setAptKindFilter(
                            e.target.value as "all" | "type1" | "type2",
                          )
                        }
                      >
                        <option value="all">{t(locale, "Tutti", "All")}</option>
                        <option value="type1">
                          {t(locale, "Camere singole", "Single rooms")}
                        </option>
                        <option value="type2">
                          {t(locale, "Camere doppie", "Twin rooms")}
                        </option>
                      </select>
                    </label>
                    <label className="block space-y-0.5 text-[11px]">
                      <span className="text-[var(--muted)]">
                        {t(locale, "Tipo stanza", "Room type")}
                      </span>
                      <select
                        className={cn(control, "w-full")}
                        value={roomTypeFilter}
                        onChange={(e) =>
                          setRoomTypeFilter(e.target.value as RoomType | "all")
                        }
                      >
                        <option value="all">
                          {t(locale, "Tutte", "All")}
                        </option>
                        <option value="single">
                          {t(locale, "Singola", "Single")}
                        </option>
                        <option value="twin">
                          {t(locale, "Doppia", "Twin")}
                        </option>
                      </select>
                    </label>
                    <label className="block space-y-0.5 text-[11px]">
                      <span className="text-[var(--muted)]">
                        {t(locale, "Stato occupazione", "Occupancy status")}
                      </span>
                      <select
                        className={cn(control, "w-full")}
                        value={statusFilter}
                        onChange={(e) =>
                          setStatusFilter(
                            e.target.value as BedDayStatus | "all",
                          )
                        }
                      >
                        <option value="all">
                          {t(locale, "Tutti", "All")}
                        </option>
                        <option value="occupied">
                          {bedDayStatusLabel(locale, "occupied")}
                        </option>
                        <option value="available">
                          {bedDayStatusLabel(locale, "available")}
                        </option>
                        <option value="reserved">
                          {bedDayStatusLabel(locale, "reserved")}
                        </option>
                        <option value="departing">
                          {bedDayStatusLabel(locale, "departing")}
                        </option>
                        <option value="maintenance">
                          {bedDayStatusLabel(locale, "maintenance")}
                        </option>
                      </select>
                    </label>
                    <label className="block space-y-0.5 text-[11px]">
                      <span className="text-[var(--muted)]">
                        {t(locale, "Piano", "Floor")}
                      </span>
                      <select
                        className={cn(control, "w-full")}
                        value={floorFilter}
                        onChange={(e) =>
                          setFloorFilter(
                            e.target.value as "all" | "1" | "2" | "3",
                          )
                        }
                      >
                        <option value="all">
                          {t(locale, "Tutti", "All")}
                        </option>
                        <option value="1">1</option>
                        <option value="2">2</option>
                        <option value="3">3</option>
                      </select>
                    </label>
                    <label className="block space-y-0.5 text-[11px]">
                      <span className="text-[var(--muted)]">
                        {t(
                          locale,
                          "Inizio vista annuale",
                          "Year view start month",
                        )}
                      </span>
                      <select
                        className={cn(control, "w-full")}
                        value={yearOriginMonth}
                        onChange={(e) =>
                          setYearOriginMonth(Number(e.target.value))
                        }
                      >
                        {Array.from({ length: 12 }, (_, m) => (
                          <option key={m} value={m}>
                            {format(new Date(2026, m, 1), "MMMM", {
                              locale: dateLocale,
                            })}
                          </option>
                        ))}
                      </select>
                    </label>
                    <div>
                      <p className="text-[11px] text-[var(--muted)]">
                        {t(
                          locale,
                          "Disponibilità per periodo",
                          "Availability date range",
                        )}
                      </p>
                      <div className="mt-0.5 grid grid-cols-2 gap-1.5">
                        <Input
                          type="date"
                          value={availFrom}
                          onChange={(e) => setAvailFrom(e.target.value)}
                          className="h-7 text-[11px]"
                        />
                        <Input
                          type="date"
                          value={availTo}
                          onChange={(e) => setAvailTo(e.target.value)}
                          className="h-7 text-[11px]"
                        />
                      </div>
                      {availableBedIds ? (
                        <p className="mt-1 text-[10px] text-[var(--muted)]">
                          {t(locale, "Posti liberi", "Beds free")}:{" "}
                          <span className="font-medium text-[var(--foreground)]">
                            {availableBedIds.size}
                          </span>
                        </p>
                      ) : null}
                      <label className="mt-1.5 flex items-center gap-1.5 text-[11px]">
                        <input
                          type="checkbox"
                          checked={onlyAvailable}
                          onChange={(e) => setOnlyAvailable(e.target.checked)}
                          className="rounded border-[var(--border)]"
                        />
                        {t(
                          locale,
                          "Mostra solo disponibili",
                          "Show only available",
                        )}
                      </label>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>

            <Button size="sm" className="h-8" onClick={findABed}>
              {t(locale, "Trova un posto", "Find a bed")}
            </Button>

            <div className="relative" ref={moreRef}>
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8"
                aria-label={t(locale, "Altro", "More")}
                aria-expanded={moreOpen}
                onClick={() => {
                  setFiltersOpen(false);
                  setMoreOpen((o) => !o);
                }}
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
              {moreOpen ? (
                <div className="absolute right-0 top-full z-40 mt-1 w-[220px] rounded-md border border-[var(--border)] bg-[var(--surface)] py-1 shadow-md">
                  <button
                    type="button"
                    className="flex w-full items-center justify-between px-3 py-1.5 text-left text-xs hover:bg-[var(--surface-muted)]"
                    onClick={() => {
                      setMoreOpen(false);
                      setMovementsOpen(true);
                    }}
                  >
                    <span>
                      {t(locale, "Arrivi e partenze", "Arrivals & departures")}
                    </span>
                    <span className="tabular-nums text-[var(--muted)]">
                      {arrivals.length + departures.length}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="w-full px-3 py-1.5 text-left text-xs hover:bg-[var(--surface-muted)]"
                    onClick={() => {
                      expandAll();
                      setMoreOpen(false);
                    }}
                  >
                    {t(locale, "Espandi tutto", "Expand all")}
                  </button>
                  <button
                    type="button"
                    className="w-full px-3 py-1.5 text-left text-xs hover:bg-[var(--surface-muted)]"
                    onClick={() => {
                      collapseAll();
                      setMoreOpen(false);
                    }}
                  >
                    {t(locale, "Comprimi tutto", "Collapse all")}
                  </button>
                </div>
              ) : null}
            </div>

            <div className="relative" ref={movementsRef}>
              {movementsOpen ? (
                <div className="absolute right-0 top-full z-40 mt-1 w-[min(92vw,420px)] rounded-md border border-[var(--border)] bg-[var(--surface)] p-3 shadow-md">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <p className="mb-1.5 text-[11px] font-medium text-[var(--muted)]">
                        {t(locale, "Arrivi", "Arrivals")}
                      </p>
                      <ScrollArea className="max-h-40">
                        <ul className="space-y-1 text-xs">
                          {arrivals.length === 0 ? (
                            <li className="text-[var(--muted)]">
                              {t(locale, "Nessun arrivo", "No arrivals")}
                            </li>
                          ) : (
                            arrivals.map((row) => (
                              <li key={row.key}>
                                <button
                                  type="button"
                                  className="w-full rounded px-1.5 py-1 text-left hover:bg-[var(--surface-muted)]"
                                  onClick={() => {
                                    if (row.bedId) setSelectedBedId(row.bedId);
                                    setMovementsOpen(false);
                                  }}
                                >
                                  <span className="font-medium">
                                    {row.label}
                                  </span>
                                  <span className="mt-0.5 block text-[var(--muted)]">
                                    {format(parseISO(row.date), "d MMM yyyy", {
                                      locale: dateLocale,
                                    })}{" "}
                                    · {row.sub}
                                  </span>
                                </button>
                              </li>
                            ))
                          )}
                        </ul>
                      </ScrollArea>
                    </div>
                    <div>
                      <p className="mb-1.5 text-[11px] font-medium text-[var(--muted)]">
                        {t(locale, "Partenze", "Departures")}
                      </p>
                      <ScrollArea className="max-h-40">
                        <ul className="space-y-1 text-xs">
                          {departures.length === 0 ? (
                            <li className="text-[var(--muted)]">
                              {t(locale, "Nessuna partenza", "No departures")}
                            </li>
                          ) : (
                            departures.map((row) => (
                              <li key={row.key}>
                                <button
                                  type="button"
                                  className="w-full rounded px-1.5 py-1 text-left hover:bg-[var(--surface-muted)]"
                                  onClick={() => {
                                    setSelectedBedId(row.bedId);
                                    setMovementsOpen(false);
                                  }}
                                >
                                  <span className="font-medium">
                                    {row.label}
                                  </span>
                                  <span className="mt-0.5 block text-[var(--muted)]">
                                    {format(parseISO(row.date), "d MMM yyyy", {
                                      locale: dateLocale,
                                    })}{" "}
                                    · {row.sub}
                                  </span>
                                </button>
                              </li>
                            ))
                          )}
                        </ul>
                      </ScrollArea>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {viewMode === "timeline" ? (
          <OccupancyTimeline
            locale={locale}
            state={state}
            hierarchy={hierarchy}
            selectedDate={selectedDate}
            mode={mode}
            yearOriginMonth={yearOriginMonth}
            demoToday={DEMO_TODAY}
            collapsedApts={collapsedApts}
            onToggleApartment={toggleApt}
            onOpenBed={setSelectedBedId}
            onOpenApartment={setSelectedApartmentId}
            onModeCycle={cycleMode}
            highlightedBedIds={onlyAvailable ? availableBedIds : null}
            focusApartmentId={focusApartmentId}
            onClearFocus={() => setFocusApartmentId(null)}
          />
        ) : null}
        {viewMode === "timeline" ? (
          <OccupancyLegend
            locale={locale}
            className="shrink-0 border-t border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 pr-28 md:px-5"
          />
        ) : (
          <div className="min-h-0 flex-1 overflow-auto px-4 pb-20 md:px-5">
            <ApartmentMap
              locale={locale}
              items={mapItems}
              selectedApartmentId={selectedApartmentId}
              onSelectApartment={(id) =>
                setSelectedApartmentId((prev) => (prev === id ? null : id))
              }
            />
          </div>
        )}
      </div>

      <ApartmentDetailModal
        locale={locale}
        state={state}
        item={selectedApartment}
        open={selectedApartmentId !== null && selectedApartment !== null}
        asOf={asOf}
        onClose={() => setSelectedApartmentId(null)}
        onOpenBed={setSelectedBedId}
        onViewCalendar={() => {
          setSelectedApartmentId(null);
          setViewMode("timeline");
        }}
      />

      <BedDrawer
        bedId={selectedBedId}
        open={selectedBedId !== null}
        onClose={() => setSelectedBedId(null)}
        locale={locale}
      />
    </>
  );
}
