import type { BedDayStatus } from "@/lib/selectors";
import type { Locale } from "@/lib/types";

/**
 * Semantic bed-status colors for the Occupancy module.
 * Use built-in Tailwind color utilities so map dots always paint
 * (custom --status-* theme tokens were not emitted by the CSS pipeline).
 */
export const BED_STATUS_DOT: Record<BedDayStatus, string> = {
  // Green = free, grey = taken, red = out of service (same logic as the overview).
  available: "bg-accent",
  occupied: "bg-stone-300",
  reserved: "bg-warning",
  pending: "bg-warning ring-1 ring-warning/50",
  maintenance: "bg-danger",
  departing: "bg-sky-500",
};

export const BED_STATUS_PILL: Record<BedDayStatus, string> = {
  available: "bg-accent-soft text-accent border-transparent",
  occupied: "bg-stone-100 text-stone-500 border-transparent",
  reserved: "bg-warning-soft text-warning border-transparent",
  pending: "bg-warning-soft text-warning border-transparent",
  maintenance: "bg-danger-soft text-danger border-transparent",
  departing: "bg-sky-100 text-sky-700 border-transparent",
};

export function bedDayStatusLabel(locale: Locale, status: BedDayStatus) {
  const map: Record<BedDayStatus, { it: string; en: string }> = {
    occupied: { it: "Occupato", en: "Occupied" },
    available: { it: "Disponibile", en: "Available" },
    reserved: { it: "Prenotato", en: "Reserved" },
    pending: { it: "In attesa", en: "Pending" },
    maintenance: { it: "Fuori servizio", en: "Out of service" },
    departing: { it: "Prossima partenza", en: "Upcoming departure" },
  };
  return map[status][locale];
}
