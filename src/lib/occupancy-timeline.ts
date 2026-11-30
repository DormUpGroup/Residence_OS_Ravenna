/**
 * Shared occupancy timeline engine.
 *
 * Interval convention (date-only contracts):
 * - Start and end dates are calendar dates in Europe/Rome (stored as YYYY-MM-DD).
 * - A stay covers every night from start through end inclusive
 *   → visual span is [startOfDay(start), startOfDay(end) + 1 day).
 * - Same-day turnover (A ends D, B starts D): both intervals cover day D.
 *   Property-level morning/afternoon rules are not modeled; documented in DESIGN.md.
 */
import {
  addDays,
  addMonths,
  addYears,
  differenceInCalendarDays,
  differenceInMilliseconds,
  endOfMonth,
  format,
  isSameDay,
  isSaturday,
  isSunday,
  max as maxDate,
  min as minDate,
  parseISO,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subDays,
  subMonths,
  subYears,
} from "date-fns";
import { enUS, it } from "date-fns/locale";
import type { Bed, Locale, ResidenceState, Resident } from "@/lib/types";
import { DEMO_TODAY } from "@/lib/demo-clock";

function dfLocale(locale: Locale) {
  return locale === "it" ? it : enUS;
}

export type TimelineMode = "day" | "week" | "month" | "year";

/** @deprecated Use TimelineMode — kept for any residual imports */
export type TimelineZoom = TimelineMode;

export type TimelineBookingKind =
  | "occupied"
  | "reserved"
  | "pending"
  | "maintenance";

export type TimelineColumn = {
  key: string;
  start: Date;
  endExclusive: Date;
  widthPx: number;
  labelPrimary: string;
  labelSecondary?: string;
  isToday?: boolean;
  isWeekend?: boolean;
  isMajor?: boolean;
};

export type TimelineGeometry = {
  mode: TimelineMode;
  selectedDate: Date;
  visibleStart: Date;
  visibleEndExclusive: Date;
  totalMs: number;
  trackWidthPx: number;
  columns: TimelineColumn[];
  pxPerMs: number;
  yearOriginMonth: number;
};

export type TimelineBookingSegment = {
  id: string;
  kind: TimelineBookingKind;
  /** Inclusive contract dates */
  start: Date;
  end: Date;
  leftPx: number;
  widthPx: number;
  continuesLeft: boolean;
  continuesRight: boolean;
  label: string;
  initials: string;
  bedId: string;
  apartmentCode?: string;
  bedCode?: string;
  residentId?: string;
  monthlyRent?: number;
  statusLabel: string;
};

export type TimelineRange = {
  start: Date;
  end: Date;
  days: Date[];
  dayCount: number;
};

/** Academic-year default: September (0-indexed). */
export const DEFAULT_YEAR_ORIGIN_MONTH = 8;

export function parseDateOnly(iso: string): Date {
  return startOfDay(parseISO(iso));
}

/** Inclusive end → exclusive end instant for geometry. */
export function inclusiveEndToExclusive(endInclusive: Date): Date {
  return addDays(startOfDay(endInclusive), 1);
}

export function getVisibleInterval(
  selectedDate: Date,
  mode: TimelineMode,
  yearOriginMonth: number = DEFAULT_YEAR_ORIGIN_MONTH,
): { visibleStart: Date; visibleEndExclusive: Date } {
  const day = startOfDay(selectedDate);

  if (mode === "day") {
    return {
      visibleStart: day,
      visibleEndExclusive: addDays(day, 1),
    };
  }

  if (mode === "week") {
    const start = startOfWeek(day, { weekStartsOn: 1 });
    return {
      visibleStart: start,
      visibleEndExclusive: addDays(start, 7),
    };
  }

  if (mode === "month") {
    const start = startOfMonth(day);
    return {
      visibleStart: start,
      visibleEndExclusive: addDays(startOfDay(endOfMonth(day)), 1),
    };
  }

  // Year: 12 months from origin month containing selectedDate
  let year = day.getFullYear();
  if (day.getMonth() < yearOriginMonth) year -= 1;
  const start = startOfDay(new Date(year, yearOriginMonth, 1));
  return {
    visibleStart: start,
    visibleEndExclusive: addMonths(start, 12),
  };
}

export function columnWidthPx(mode: TimelineMode, viewportHint = 1100): number {
  if (mode === "day") return Math.max(640, viewportHint - 200);
  if (mode === "week") return Math.max(100, Math.floor((viewportHint - 200) / 7));
  if (mode === "month") return 40;
  // year: ~2.6px per day → ~95px/month average
  return 3;
}

export function buildTimelineGeometry(
  selectedDate: Date,
  mode: TimelineMode,
  options?: {
    yearOriginMonth?: number;
    trackMinWidth?: number;
    locale?: Locale;
  },
): TimelineGeometry {
  const locale = options?.locale ?? "it";
  const yearOriginMonth =
    options?.yearOriginMonth ?? DEFAULT_YEAR_ORIGIN_MONTH;
  const { visibleStart, visibleEndExclusive } = getVisibleInterval(
    selectedDate,
    mode,
    yearOriginMonth,
  );
  const totalMs = Math.max(
    1,
    differenceInMilliseconds(visibleEndExclusive, visibleStart),
  );

  const columns = getTimelineColumns(
    visibleStart,
    visibleEndExclusive,
    mode,
    locale,
    options?.trackMinWidth,
  );
  const trackWidthPx = columns.reduce((s, c) => s + c.widthPx, 0);
  const pxPerMs = trackWidthPx / totalMs;

  return {
    mode,
    selectedDate: startOfDay(selectedDate),
    visibleStart,
    visibleEndExclusive,
    totalMs,
    trackWidthPx,
    columns,
    pxPerMs,
    yearOriginMonth,
  };
}

export function getTimelineColumns(
  visibleStart: Date,
  visibleEndExclusive: Date,
  mode: TimelineMode,
  locale: Locale,
  trackMinWidth = 900,
): TimelineColumn[] {
  const today = DEMO_TODAY;
  const demoToday = DEMO_TODAY;

  if (mode === "day") {
    const width = Math.max(640, trackMinWidth - 180);
    const hours: TimelineColumn[] = [];
    for (let h = 0; h < 24; h++) {
      const start = new Date(visibleStart);
      start.setHours(h, 0, 0, 0);
      const end = new Date(visibleStart);
      end.setHours(h + 1, 0, 0, 0);
      hours.push({
        key: `h-${h}`,
        start,
        endExclusive: end,
        widthPx: width / 24,
        labelPrimary: h % 3 === 0 ? `${String(h).padStart(2, "0")}` : "",
        labelSecondary: h === 0 ? formatDayHeader(visibleStart, locale) : undefined,
        isToday: isSameDay(visibleStart, demoToday),
        isMajor: h % 6 === 0,
      });
    }
    return hours;
  }

  if (mode === "week") {
    const colW = Math.max(108, Math.floor((trackMinWidth - 180) / 7));
    const loc = dfLocale(locale);
    return Array.from({ length: 7 }, (_, i) => {
      const start = addDays(visibleStart, i);
      const weekend = isSaturday(start) || isSunday(start);
      return {
        key: start.toISOString(),
        start,
        endExclusive: addDays(start, 1),
        widthPx: colW,
        labelPrimary: format(start, "EEE", { locale: loc }),
        labelSecondary: format(start, "d MMM", { locale: loc }),
        isToday: isSameDay(start, demoToday),
        isWeekend: weekend,
        isMajor: true,
      };
    });
  }

  if (mode === "month") {
    const dayCount = differenceInCalendarDays(
      visibleEndExclusive,
      visibleStart,
    );
    const colW = 40;
    const loc = dfLocale(locale);
    return Array.from({ length: dayCount }, (_, i) => {
      const start = addDays(visibleStart, i);
      const weekend = isSaturday(start) || isSunday(start);
      const major = start.getDay() === 1 || i === 0;
      return {
        key: start.toISOString(),
        start,
        endExclusive: addDays(start, 1),
        widthPx: colW,
        labelPrimary: format(start, "d"),
        labelSecondary:
          i === 0 || start.getDate() === 1
            ? format(start, "MMM", { locale: loc })
            : undefined,
        isToday: isSameDay(start, demoToday),
        isWeekend: weekend,
        isMajor: major,
      };
    });
  }

  // year — month columns; geometry remains day-accurate via pxPerMs
  const months: TimelineColumn[] = [];
  let cursor = visibleStart;
  const loc = dfLocale(locale);
  while (cursor < visibleEndExclusive) {
    const monthEnd = minDate([
      addMonths(startOfMonth(cursor), 1),
      visibleEndExclusive,
    ]);
    const days = differenceInCalendarDays(monthEnd, cursor);
    months.push({
      key: cursor.toISOString(),
      start: cursor,
      endExclusive: monthEnd,
      widthPx: Math.max(72, days * 3),
      labelPrimary: format(cursor, "MMM", { locale: loc }),
      labelSecondary: format(cursor, "yyyy"),
      isToday: demoToday >= cursor && demoToday < monthEnd,
      isMajor: true,
    });
    cursor = monthEnd;
  }
  void today;
  return months;
}

function formatDayHeader(d: Date, locale: Locale): string {
  return format(d, "EEEE d MMMM", { locale: dfLocale(locale) });
}

export function timeToPosition(
  geometry: TimelineGeometry,
  instant: Date,
): number {
  const ms = differenceInMilliseconds(instant, geometry.visibleStart);
  return Math.max(0, Math.min(geometry.trackWidthPx, ms * geometry.pxPerMs));
}

export function positionToTime(
  geometry: TimelineGeometry,
  xPx: number,
): Date {
  const ms = (xPx / geometry.pxPerMs) | 0;
  return new Date(geometry.visibleStart.getTime() + ms);
}

export function clipIntervalToGeometry(
  geometry: TimelineGeometry,
  startInclusive: Date,
  endInclusive: Date,
): {
  leftPx: number;
  widthPx: number;
  continuesLeft: boolean;
  continuesRight: boolean;
} | null {
  const segStart = startOfDay(startInclusive);
  const segEndExclusive = inclusiveEndToExclusive(endInclusive);

  if (
    segEndExclusive <= geometry.visibleStart ||
    segStart >= geometry.visibleEndExclusive
  ) {
    return null;
  }

  const clippedStart = maxDate([segStart, geometry.visibleStart]);
  const clippedEnd = minDate([segEndExclusive, geometry.visibleEndExclusive]);
  const leftPx = timeToPosition(geometry, clippedStart);
  const rightPx = timeToPosition(geometry, clippedEnd);
  const widthPx = Math.max(2, rightPx - leftPx);

  return {
    leftPx,
    widthPx,
    continuesLeft: segStart < geometry.visibleStart,
    continuesRight: segEndExclusive > geometry.visibleEndExclusive,
  };
}

function personLabel(firstName: string, lastName: string): string {
  return `${firstName} ${lastName}`;
}

function initialsOf(firstName: string, lastName: string): string {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

function statusLabel(
  kind: TimelineBookingKind,
  locale: Locale,
): string {
  const map: Record<TimelineBookingKind, [string, string]> = {
    occupied: ["Occupato", "Occupied"],
    reserved: ["Prenotato", "Reserved"],
    pending: ["Offerta in attesa", "Pending offer"],
    maintenance: ["Fuori servizio", "Out of service"],
  };
  const [it, en] = map[kind];
  return locale === "it" ? it : en;
}

export function bookingSegmentsForBed(
  state: ResidenceState,
  bed: Bed,
  geometry: TimelineGeometry,
  locale: Locale,
): TimelineBookingSegment[] {
  const segments: TimelineBookingSegment[] = [];
  const room = state.rooms.find((r) => r.id === bed.roomId);
  const apartment = room
    ? state.apartments.find((a) => a.id === room.apartmentId)
    : undefined;

  if (bed.status === "maintenance") {
    const clip = clipIntervalToGeometry(
      geometry,
      geometry.visibleStart,
      addDays(geometry.visibleEndExclusive, -1),
    );
    if (clip) {
      segments.push({
        id: `mnt-${bed.id}`,
        kind: "maintenance",
        start: geometry.visibleStart,
        end: addDays(geometry.visibleEndExclusive, -1),
        ...clip,
        continuesLeft: true,
        continuesRight: true,
        label: locale === "it" ? "Fuori servizio" : "Out of service",
        initials: "FS",
        bedId: bed.id,
        apartmentCode: apartment?.code,
        bedCode: bed.code,
        statusLabel: statusLabel("maintenance", locale),
      });
    }
    return segments;
  }

  const resident = state.residents.find(
    (r) => r.bedId === bed.id && r.status !== "alumni",
  );
  if (resident) {
    const start = parseDateOnly(resident.moveIn);
    const end = parseDateOnly(resident.moveOut);
    const clip = clipIntervalToGeometry(geometry, start, end);
    if (clip) {
      const contract = state.contracts.find(
        (c) =>
          c.residentId === resident.id ||
          (c.bedId === bed.id &&
            c.status !== "ended" &&
            c.status !== "draft"),
      );
      segments.push({
        id: `res-${resident.id}`,
        kind: "occupied",
        start,
        end,
        ...clip,
        label: personLabel(resident.firstName, resident.lastName),
        initials: initialsOf(resident.firstName, resident.lastName),
        bedId: bed.id,
        apartmentCode: apartment?.code,
        bedCode: bed.code,
        residentId: resident.id,
        monthlyRent: contract?.monthlyRent ?? room?.monthlyRent,
        statusLabel: statusLabel("occupied", locale),
      });
    }
  }

  for (const reservation of state.reservations) {
    if (reservation.bedId !== bed.id) continue;
    if (reservation.status !== "confirmed" && reservation.status !== "pending") {
      continue;
    }
    // Skip reservation if it fully overlaps an active resident on same bed
    // (demo data may link both); still show pending offers.
    const start = parseDateOnly(reservation.startDate);
    const end = parseDateOnly(reservation.endDate);
    if (resident && reservation.status === "confirmed") {
      const rStart = parseDateOnly(resident.moveIn);
      const rEnd = parseDateOnly(resident.moveOut);
      if (start >= rStart && end <= rEnd) continue;
    }

    const clip = clipIntervalToGeometry(geometry, start, end);
    if (!clip) continue;

    const person =
      (reservation.residentId &&
        state.residents.find((r) => r.id === reservation.residentId)) ||
      (reservation.applicantId &&
        state.applicants.find((a) => a.id === reservation.applicantId));

    const label = person
      ? personLabel(person.firstName, person.lastName)
      : locale === "it"
        ? "Prenotazione"
        : "Reservation";
    const initials = person
      ? initialsOf(person.firstName, person.lastName)
      : "P";

    const kind: TimelineBookingKind =
      reservation.status === "confirmed" ? "reserved" : "pending";

    segments.push({
      id: `rsv-${reservation.id}`,
      kind,
      start,
      end,
      ...clip,
      label,
      initials,
      bedId: bed.id,
      apartmentCode: apartment?.code,
      bedCode: bed.code,
      residentId: reservation.residentId,
      monthlyRent: room?.monthlyRent,
      statusLabel: statusLabel(kind, locale),
    });
  }

  return segments;
}

/** Aggregate segments for collapsed apartment row. */
export function bookingSegmentsForApartment(
  state: ResidenceState,
  beds: Bed[],
  geometry: TimelineGeometry,
  locale: Locale,
): TimelineBookingSegment[] {
  return beds.flatMap((bed) =>
    bookingSegmentsForBed(state, bed, geometry, locale).map((s) => ({
      ...s,
      id: `agg-${s.id}`,
    })),
  );
}

export const BOOKING_BAR_CLASS: Record<TimelineBookingKind, string> = {
  occupied:
    "bg-stone-200 text-stone-700 border border-stone-300",
  reserved:
    "bg-[var(--warning-soft)] text-[var(--warning)] border border-[var(--warning)]/30",
  pending:
    "bg-transparent text-[var(--warning)] border border-dashed border-[var(--warning)]/55",
  maintenance:
    "bg-[var(--danger-soft)] text-[var(--danger)] border border-[var(--danger)]/25 bg-[repeating-linear-gradient(-45deg,transparent,transparent_3px,rgba(185,28,28,0.06)_3px,rgba(185,28,28,0.06)_6px)]",
};

/** Occupied stay ending within 14 days: sky, like "departing" on the map. */
export const DEPARTING_BAR_CLASS = "bg-sky-100 text-sky-800 border border-sky-400";

/** Free time from today on: light green, like "available" on the map. */
export const FREE_TRACK_CLASS = "bg-[var(--accent-soft)]/70";

export function labelDensity(
  widthPx: number,
): "full" | "name" | "initials" | "dot" {
  if (widthPx >= 150) return "full";
  if (widthPx >= 70) return "name";
  if (widthPx >= 26) return "initials";
  return "dot";
}

export function shiftSelectedDate(
  selected: Date,
  mode: TimelineMode,
  direction: -1 | 1,
): Date {
  const d = startOfDay(selected);
  if (mode === "day") return direction > 0 ? addDays(d, 1) : subDays(d, 1);
  if (mode === "week") return direction > 0 ? addDays(d, 7) : subDays(d, 7);
  if (mode === "month")
    return direction > 0 ? addMonths(d, 1) : subMonths(d, 1);
  return direction > 0 ? addYears(d, 1) : subYears(d, 1);
}

export function formatPeriodLabel(
  geometry: TimelineGeometry,
  locale: Locale,
): string {
  const loc = dfLocale(locale);
  const { mode, visibleStart, visibleEndExclusive, selectedDate } = geometry;
  if (mode === "day") {
    return format(selectedDate, "EEEE d MMMM yyyy", { locale: loc });
  }
  if (mode === "week") {
    const end = addDays(visibleEndExclusive, -1);
    return `${format(visibleStart, "d MMM", { locale: loc })} – ${format(end, "d MMM yyyy", { locale: loc })}`;
  }
  if (mode === "month") {
    return format(selectedDate, "MMMM yyyy", { locale: loc });
  }
  const end = addDays(visibleEndExclusive, -1);
  return `${format(visibleStart, "MMM yyyy", { locale: loc })} – ${format(end, "MMM yyyy", { locale: loc })}`;
}

/** Compatibility shim for older call sites expecting day arrays. */
export function buildTimelineRange(
  anchor: Date,
  mode: TimelineMode,
  yearOriginMonth = DEFAULT_YEAR_ORIGIN_MONTH,
): TimelineRange {
  const { visibleStart, visibleEndExclusive } = getVisibleInterval(
    anchor,
    mode,
    yearOriginMonth,
  );
  const dayCount = differenceInCalendarDays(
    visibleEndExclusive,
    visibleStart,
  );
  const days = Array.from({ length: dayCount }, (_, i) =>
    addDays(visibleStart, i),
  );
  return {
    start: visibleStart,
    end: addDays(visibleEndExclusive, -1),
    days,
    dayCount,
  };
}

export function dayColumnWidthPx(mode: TimelineMode): number {
  return columnWidthPx(mode);
}

export function isArrivalOnDay(resident: Resident, day: Date): boolean {
  return isSameDay(parseDateOnly(resident.moveIn), day);
}

export function isDepartureOnDay(resident: Resident, day: Date): boolean {
  return isSameDay(parseDateOnly(resident.moveOut), day);
}
