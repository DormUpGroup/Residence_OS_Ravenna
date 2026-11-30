"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type WheelEvent,
} from "react";
import { format } from "date-fns";
import { enUS, it } from "date-fns/locale";
import { ChevronDown } from "lucide-react";
import {
  BOOKING_BAR_CLASS,
  DEPARTING_BAR_CLASS,
  FREE_TRACK_CLASS,
  bookingSegmentsForApartment,
  bookingSegmentsForBed,
  buildTimelineGeometry,
  labelDensity,
  timeToPosition,
  type TimelineBookingSegment,
  type TimelineGeometry,
  type TimelineMode,
} from "@/lib/occupancy-timeline";
import type { Apartment, Bed, Locale, ResidenceState, Room } from "@/lib/types";
import { cn } from "@/lib/utils";

const LABEL_W = 176;
const GROUP_H = 28;
const ROW_H = 34;
const HEADER_H = 44;

type HierarchyItem = {
  apartment: Apartment;
  roomBlocks: Array<{ room: Room; beds: Bed[] }>;
  bedCount: number;
};

function t(locale: Locale, itText: string, enText: string) {
  return locale === "it" ? itText : enText;
}

export function OccupancyTimeline({
  locale,
  state,
  hierarchy,
  selectedDate,
  mode,
  yearOriginMonth,
  demoToday,
  collapsedApts,
  onToggleApartment,
  onOpenBed,
  onOpenApartment,
  onModeCycle,
  highlightedBedIds,
  focusApartmentId,
  onClearFocus,
}: {
  locale: Locale;
  state: ResidenceState;
  hierarchy: HierarchyItem[];
  selectedDate: Date;
  mode: TimelineMode;
  yearOriginMonth: number;
  demoToday: Date;
  collapsedApts: Set<string>;
  onToggleApartment: (apartmentId: string) => void;
  onOpenBed: (bedId: string) => void;
  onOpenApartment?: (apartmentId: string) => void;
  onModeCycle?: (direction: 1 | -1) => void;
  highlightedBedIds?: Set<string> | null;
  /** Apartment to bring into view and tint (set when arriving from an overview tile). */
  focusApartmentId?: string | null;
  /** Called when the pointer reaches the focused apartment: the tint then goes away. */
  onClearFocus?: () => void;
}) {
  const dateLocale = locale === "it" ? it : enUS;
  const scrollRef = useRef<HTMLDivElement>(null);

  // Arriving from a tile: scroll the apartment to the top instead of starting at the first bed.
  useEffect(() => {
    if (!focusApartmentId) return;
    const container = scrollRef.current;
    const target = container?.querySelector<HTMLElement>(`[data-apartment="${focusApartmentId}"]`);
    if (container && target) {
      const header = container.querySelector<HTMLElement>("[data-timeline-header]");
      const offset =
        target.getBoundingClientRect().top -
        container.getBoundingClientRect().top +
        container.scrollTop -
        (header?.offsetHeight ?? 0);
      container.scrollTo({ top: Math.max(0, offset) });
    }
    // Only on arrival; later hover clearing must not scroll again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusApartmentId === null]);

  const geometry = useMemo(
    () =>
      buildTimelineGeometry(selectedDate, mode, {
        yearOriginMonth,
        trackMinWidth: 1100,
        locale,
      }),
    [selectedDate, mode, yearOriginMonth, locale],
  );

  const todayLeft = useMemo(() => {
    if (
      demoToday < geometry.visibleStart ||
      demoToday >= geometry.visibleEndExclusive
    ) {
      return null;
    }
    return timeToPosition(geometry, demoToday) + geometry.pxPerMs * 43_200_000;
  }, [geometry, demoToday]);

  const onWheel = (e: WheelEvent) => {
    if (!e.ctrlKey || !onModeCycle) return;
    e.preventDefault();
    onModeCycle(e.deltaY > 0 ? 1 : -1);
  };

  return (
    <div
      ref={scrollRef}
      className="min-h-0 flex-1 overflow-auto border-t border-[var(--border)] bg-[var(--surface)]"
      onWheel={onWheel}
    >
      <div style={{ minWidth: LABEL_W + geometry.trackWidthPx }}>
        <TimelineHeader
          geometry={geometry}
          dateLocale={dateLocale}
          labelWidth={LABEL_W}
          todayLeft={todayLeft}
        />

        {hierarchy.map(({ apartment, roomBlocks, bedCount }) => {
          const beds = roomBlocks.flatMap((rb) => rb.beds);
          const collapsed = collapsedApts.has(apartment.id);
          const asOfOccupied = beds.filter((b) => {
            const segs = bookingSegmentsForBed(state, b, geometry, locale);
            return segs.some(
              (s) =>
                s.kind === "occupied" &&
                s.start <= demoToday &&
                s.end >= demoToday,
            );
          }).length;

          return (
            <div
              key={apartment.id}
              data-apartment={apartment.id}
              className="relative"
              onMouseEnter={apartment.id === focusApartmentId ? onClearFocus : undefined}
            >
              {apartment.id === focusApartmentId ? (
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0 z-20 bg-amber-300/25 ring-2 ring-inset ring-amber-400"
                />
              ) : null}
              <ApartmentGroupRow
                locale={locale}
                apartment={apartment}
                bedCount={bedCount}
                occupied={asOfOccupied}
                collapsed={collapsed}
                geometry={geometry}
                state={state}
                beds={beds}
                todayLeft={todayLeft}
                onToggle={() => onToggleApartment(apartment.id)}
                onOpenApartment={
                  onOpenApartment
                    ? () => onOpenApartment(apartment.id)
                    : undefined
                }
              />

              {!collapsed
                ? beds.map((bed) => (
                    <BedTimelineRow
                      key={bed.id}
                      locale={locale}
                      state={state}
                      bed={bed}
                      geometry={geometry}
                      demoToday={demoToday}
                      todayLeft={todayLeft}
                      highlighted={highlightedBedIds?.has(bed.id) ?? false}
                      onOpenBed={onOpenBed}
                    />
                  ))
                : null}
            </div>
          );
        })}

        {hierarchy.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-[var(--muted)]">
            {t(
              locale,
              "Nessun posto con i filtri attuali",
              "No beds match current filters",
            )}
          </p>
        ) : null}
      </div>
    </div>
  );
}

function TimelineHeader({
  geometry,
  dateLocale,
  labelWidth,
  todayLeft,
}: {
  geometry: TimelineGeometry;
  dateLocale: Locale | typeof it | typeof enUS;
  labelWidth: number;
  todayLeft: number | null;
}) {
  return (
    <div
      data-timeline-header
      className="sticky top-0 z-20 flex border-b border-[var(--border)] bg-[var(--surface)]"
      style={{ height: HEADER_H }}
    >
      <div
        className="sticky left-0 z-30 shrink-0 border-r border-[var(--border)] bg-[var(--surface)]"
        style={{ width: labelWidth }}
      />
      <div className="relative" style={{ width: geometry.trackWidthPx }}>
        <div className="flex h-full">
          {geometry.columns.map((col) => (
            <div
              key={col.key}
              className={cn(
                "flex shrink-0 flex-col items-center justify-center border-r",
                col.isMajor
                  ? "border-[var(--border)]/50"
                  : "border-[var(--border)]/25",
                col.isWeekend && "bg-[var(--surface-muted)]/50",
                col.isToday && "bg-[var(--accent-soft)]/40",
              )}
              style={{ width: col.widthPx }}
              title={format(col.start, "PPP", {
                locale: dateLocale as typeof it,
              })}
            >
              {col.labelSecondary ? (
                <span className="text-[9px] font-medium uppercase leading-none text-[var(--muted)]">
                  {col.labelSecondary}
                </span>
              ) : (
                <span className="h-[9px]" />
              )}
              <span
                className={cn(
                  "mt-0.5 text-[11px] leading-none",
                  geometry.mode === "week" || geometry.mode === "year"
                    ? "font-medium text-[var(--foreground)]"
                    : "tabular-nums",
                  col.isToday
                    ? "font-semibold text-[var(--foreground)]"
                    : "text-[var(--muted)]",
                )}
              >
                {col.labelPrimary}
              </span>
            </div>
          ))}
        </div>
        {todayLeft !== null ? (
          <div
            className="pointer-events-none absolute bottom-0 top-0 z-[1] w-px bg-[var(--accent)]"
            style={{ left: todayLeft }}
            aria-hidden
          />
        ) : null}
      </div>
    </div>
  );
}

function ApartmentGroupRow({
  locale,
  apartment,
  bedCount,
  occupied,
  collapsed,
  geometry,
  state,
  beds,
  todayLeft,
  onToggle,
  onOpenApartment,
}: {
  locale: Locale;
  apartment: Apartment;
  bedCount: number;
  occupied: number;
  collapsed: boolean;
  geometry: TimelineGeometry;
  state: ResidenceState;
  beds: Bed[];
  todayLeft: number | null;
  onToggle: () => void;
  onOpenApartment?: () => void;
}) {
  const agg = useMemo(
    () =>
      collapsed
        ? bookingSegmentsForApartment(state, beds, geometry, locale)
        : [],
    [collapsed, state, beds, geometry, locale],
  );

  return (
    <div
      className="flex border-b border-[var(--border)]/55 bg-[var(--surface-muted)]/55"
      style={{ minWidth: LABEL_W + geometry.trackWidthPx, height: GROUP_H }}
    >
      <div
        className="sticky left-0 z-10 flex shrink-0 items-center gap-0.5 border-r border-[var(--border)] bg-[var(--surface-muted)] px-1.5"
        style={{ width: LABEL_W, height: GROUP_H }}
      >
        <button
          type="button"
          onClick={onToggle}
          className="flex min-w-0 flex-1 items-center gap-1 text-left text-xs font-medium text-[var(--foreground)]"
          aria-expanded={!collapsed}
        >
          <ChevronDown
            className={cn(
              "h-3.5 w-3.5 shrink-0 text-[var(--muted)] transition-transform",
              collapsed && "-rotate-90",
            )}
          />
          <span className="font-mono">{apartment.code}</span>
          <span className="ml-auto tabular-nums text-[10px] font-normal text-[var(--muted)]">
            {occupied}/{bedCount}
          </span>
        </button>
        {onOpenApartment ? (
          <button
            type="button"
            className="shrink-0 rounded px-1 text-[10px] text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--foreground)]"
            onClick={onOpenApartment}
            title={t(locale, "Dettaglio appartamento", "Apartment details")}
          >
            ···
          </button>
        ) : null}
      </div>
      <div
        className="relative"
        style={{ width: geometry.trackWidthPx, height: GROUP_H }}
        title={
          collapsed
            ? t(
                locale,
                `Occupazione aggregata ${apartment.code}`,
                `Aggregate occupancy ${apartment.code}`,
              )
            : undefined
        }
      >
        <ColumnGrid geometry={geometry} />
        {todayLeft !== null ? (
          <div
            className="pointer-events-none absolute bottom-0 top-0 z-[1] w-px bg-[var(--accent)]/40"
            style={{ left: todayLeft }}
            aria-hidden
          />
        ) : null}
        {collapsed
          ? agg.map((seg) => (
              <div
                key={seg.id}
                className={cn(
                  "pointer-events-none absolute top-1.5 h-[16px] overflow-hidden rounded-[3px] opacity-80",
                  BOOKING_BAR_CLASS[seg.kind],
                )}
                style={{
                  left: seg.leftPx + 1,
                  width: Math.max(2, seg.widthPx - 2),
                }}
              />
            ))
          : null}
      </div>
    </div>
  );
}

function BedTimelineRow({
  locale,
  state,
  bed,
  geometry,
  demoToday,
  todayLeft,
  highlighted,
  onOpenBed,
}: {
  locale: Locale;
  state: ResidenceState;
  bed: Bed;
  geometry: TimelineGeometry;
  demoToday: Date;
  todayLeft: number | null;
  highlighted: boolean;
  onOpenBed: (bedId: string) => void;
}) {
  const segments = useMemo(
    () => bookingSegmentsForBed(state, bed, geometry, locale),
    [state, bed, geometry, locale],
  );
  // Green from today on (bars cover the booked part); beds out of service stay plain.
  const freeFromPx =
    bed.status === "maintenance" || demoToday >= geometry.visibleEndExclusive
      ? null
      : demoToday < geometry.visibleStart
        ? 0
        : (todayLeft ?? null);

  return (
    <div
      className={cn(
        "flex border-b border-[var(--border)]/30",
        highlighted && "bg-accent-soft/25",
      )}
      style={{ minWidth: LABEL_W + geometry.trackWidthPx, height: ROW_H }}
    >
      <button
        type="button"
        onClick={() => onOpenBed(bed.id)}
        className="sticky left-0 z-[5] flex shrink-0 items-center border-r border-[var(--border)] bg-[var(--surface)] px-2 pl-7 text-left hover:bg-[var(--surface-muted)]"
        style={{ width: LABEL_W, height: ROW_H }}
      >
        <span className="font-mono text-[11px] text-[var(--foreground)]">
          {bed.code}
        </span>
      </button>

      <div
        className="relative cursor-pointer"
        style={{ width: geometry.trackWidthPx, height: ROW_H }}
        role="presentation"
        onClick={(e) => {
          if (e.target === e.currentTarget) onOpenBed(bed.id);
        }}
      >
        {freeFromPx !== null ? (
          <div
            aria-hidden
            className={cn("pointer-events-none absolute inset-y-0 right-0", FREE_TRACK_CLASS)}
            style={{ left: freeFromPx }}
          />
        ) : null}
        <ColumnGrid geometry={geometry} />
        {todayLeft !== null ? (
          <div
            className="pointer-events-none absolute bottom-0 top-0 z-[1] w-px bg-[var(--accent)]/35"
            style={{ left: todayLeft }}
            aria-hidden
          />
        ) : null}

        {segments.map((seg) => (
          <BookingBlock
            key={seg.id}
            locale={locale}
            segment={seg}
            geometry={geometry}
            demoToday={demoToday}
            onOpen={() => onOpenBed(seg.bedId)}
          />
        ))}
      </div>
    </div>
  );
}

function ColumnGrid({ geometry }: { geometry: TimelineGeometry }) {
  return (
    <div className="pointer-events-none absolute inset-0 flex">
      {geometry.columns.map((col) => (
        <div
          key={col.key}
          className={cn(
            "h-full border-r",
            col.isMajor
              ? "border-[var(--border)]/40"
              : "border-[var(--border)]/15",
            col.isWeekend && "bg-[var(--surface-muted)]/35",
            col.isToday && "bg-[var(--accent-soft)]/20",
          )}
          style={{ width: col.widthPx }}
        />
      ))}
    </div>
  );
}

function BookingBlock({
  locale,
  segment,
  geometry,
  demoToday,
  onOpen,
}: {
  locale: Locale;
  segment: TimelineBookingSegment;
  geometry: TimelineGeometry;
  demoToday: Date;
  onOpen: () => void;
}) {
  const [tip, setTip] = useState(false);
  const density = labelDensity(segment.widthPx);
  const dateLocale = locale === "it" ? it : enUS;

  const rangeText = `${format(segment.start, "d MMM yyyy", { locale: dateLocale })} → ${format(segment.end, "d MMM yyyy", { locale: dateLocale })}`;

  let content: ReactNode = null;
  if (density === "full") {
    content = (
      <span className="truncate">
        {segment.label}
        <span className="ml-1 font-normal opacity-70">
          {format(segment.start, "d MMM", { locale: dateLocale })}–
          {format(segment.end, "d MMM", { locale: dateLocale })}
        </span>
      </span>
    );
  } else if (density === "name") {
    content = <span className="truncate">{segment.label}</span>;
  } else if (density === "initials") {
    content = <span className="tabular-nums">{segment.initials}</span>;
  } else {
    content = (
      <span
        className="mx-auto h-1.5 w-1.5 rounded-full bg-current opacity-70"
        aria-hidden
      />
    );
  }

  const showStartMark =
    !segment.continuesLeft &&
    segment.start >= geometry.visibleStart &&
    segment.start < geometry.visibleEndExclusive &&
    (geometry.mode === "week" ||
      geometry.mode === "month" ||
      geometry.mode === "day");
  const showEndMark =
    !segment.continuesRight &&
    segment.end >= geometry.visibleStart &&
    segment.end < geometry.visibleEndExclusive &&
    (geometry.mode === "week" ||
      geometry.mode === "month" ||
      geometry.mode === "day");

  const isDepartingSoon =
    segment.kind === "occupied" &&
    segment.end >= demoToday &&
    segment.end <= new Date(demoToday.getTime() + 14 * 86_400_000);

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onOpen();
      }}
      onMouseEnter={() => setTip(true)}
      onMouseLeave={() => setTip(false)}
      onFocus={() => setTip(true)}
      onBlur={() => setTip(false)}
      aria-label={`${segment.label}, ${segment.statusLabel}, ${rangeText}${segment.apartmentCode ? `, ${segment.apartmentCode} ${segment.bedCode}` : ""}`}
      className={cn(
        "absolute top-[5px] z-[2] flex h-[24px] items-center overflow-hidden rounded-[4px] px-1.5 text-left text-[10px] font-medium outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-[var(--accent)]",
        isDepartingSoon ? DEPARTING_BAR_CLASS : BOOKING_BAR_CLASS[segment.kind],
        density === "dot" && "justify-center px-0",
      )}
      style={{
        left: segment.leftPx + (segment.continuesLeft ? 0 : 1),
        width: Math.max(
          4,
          segment.widthPx - (segment.continuesLeft || segment.continuesRight ? 0 : 2),
        ),
        borderTopLeftRadius: segment.continuesLeft ? 0 : 4,
        borderBottomLeftRadius: segment.continuesLeft ? 0 : 4,
        borderTopRightRadius: segment.continuesRight ? 0 : 4,
        borderBottomRightRadius: segment.continuesRight ? 0 : 4,
      }}
    >
      {segment.continuesLeft ? (
        <span
          className="pointer-events-none absolute left-0 top-0 h-full w-1 bg-gradient-to-r from-black/10 to-transparent"
          aria-hidden
        />
      ) : null}
      {segment.continuesRight ? (
        <span
          className="pointer-events-none absolute right-0 top-0 h-full w-1 bg-gradient-to-l from-black/10 to-transparent"
          aria-hidden
        />
      ) : null}
      {showStartMark ? (
        <span
          className="pointer-events-none absolute left-0 top-0 h-full w-[2px] bg-current opacity-40"
          aria-hidden
        />
      ) : null}
      {showEndMark ? (
        <span
          className={cn(
            "pointer-events-none absolute right-0 top-0 h-full w-[2px] opacity-50",
            isDepartingSoon ? "bg-sky-600" : "bg-current",
          )}
          aria-hidden
        />
      ) : null}
      {content}

      {tip ? (
        <span
          role="tooltip"
          className="pointer-events-none absolute bottom-[calc(100%+6px)] left-0 z-50 w-max max-w-[240px] rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 text-left text-[11px] font-normal text-[var(--foreground)] shadow-md"
        >
          <span className="block font-medium">{segment.label}</span>
          <span className="mt-0.5 block text-[var(--muted)]">
            {[segment.apartmentCode, segment.bedCode].filter(Boolean).join(" · ")}
          </span>
          <span className="mt-1 block tabular-nums text-[var(--muted)]">
            {rangeText}
          </span>
          <span className="mt-0.5 block text-[var(--muted)]">
            {segment.statusLabel}
            {isDepartingSoon
              ? ` · ${t(locale, "Partenza imminente", "Upcoming departure")}`
              : ""}
          </span>
          {segment.monthlyRent != null ? (
            <span className="mt-0.5 block tabular-nums text-[var(--muted)]">
              {segment.monthlyRent} €/{t(locale, "mese", "mo")}
            </span>
          ) : null}
        </span>
      ) : null}
    </button>
  );
}
