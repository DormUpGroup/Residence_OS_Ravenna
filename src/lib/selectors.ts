import {
  addDays,
  differenceInCalendarDays,
  isAfter,
  isBefore,
  isWithinInterval,
  parseISO,
  startOfDay,
} from "date-fns";
import type {
  ApplicationStatus,
  Bed,
  ResidenceState,
  Reservation,
  RoomType,
} from "@/lib/types";
import { DEMO_TODAY, demoDateIso } from "@/lib/demo-clock";
import { compareTasks, effectiveTaskPriority } from "@/lib/task-priority";

/** Open tasks, most urgent first, with the priority actually in force (automatic or pinned). */
export function selectDailyPriorities(state: ResidenceState, limit = 6) {
  return state.tasks
    .filter((task) => task.status !== "done")
    .sort((a, b) => compareTasks(a, b, DEMO_TODAY))
    .slice(0, limit)
    .map((task) => ({ task, priority: effectiveTaskPriority(task, DEMO_TODAY) }));
}

export function selectOverviewMetrics(state: ResidenceState) {
  const today = DEMO_TODAY;
  const occupied = state.beds.filter((b) => b.status === "occupied").length;
  const available = state.beds.filter((b) => b.status === "available").length;
  const unanswered = state.conversations.reduce((sum, c) => sum + c.unreadCount, 0);
  const pendingApplications = state.applications.filter((a) =>
    [
      "new_inquiry",
      "availability_review",
      "offer_sent",
      "offer_accepted",
      "documents_pending",
      "deposit_pending",
      "contract_ready",
    ].includes(a.status),
  ).length;
  const pendingDeposits = state.payments.filter(
    (p) => p.type === "deposit" && p.status === "pending",
  ).length;
  const openMaintenance = state.maintenanceRequests.filter((m) =>
    ["submitted", "under_review", "assigned", "in_progress"].includes(m.status),
  ).length;

  const upcomingArrivals = state.reservations.filter((r) => {
    if (r.status === "cancelled" || r.status === "expired") return false;
    const start = parseISO(r.startDate);
    return (
      !isBefore(start, today) &&
      differenceInCalendarDays(start, today) <= 45
    );
  });

  const upcomingDepartures = state.residents.filter((r) => {
    const end = parseISO(r.moveOut);
    return (
      (r.status === "active" || r.status === "leaving") &&
      !isBefore(end, today) &&
      differenceInCalendarDays(end, today) <= 60
    );
  });

  const expiringContracts = state.contracts.filter((c) => {
    if (c.status === "ended") return false;
    const end = parseISO(c.endDate);
    return differenceInCalendarDays(end, today) <= 60 && !isBefore(end, today);
  });

  const monthRentExpected = state.contracts
    .filter((c) => c.status === "active" || c.status === "ending_soon")
    .reduce((sum, c) => sum + c.monthlyRent, 0);

  const monthRentReceived = state.payments
    .filter(
      (p) =>
        p.type === "rent" &&
        p.status === "paid" &&
        p.paidAt &&
        p.paidAt >= demoDateIso(-30),
    )
    .reduce((sum, p) => sum + p.amount, 0);

  return {
    totalBeds: state.beds.length,
    occupied,
    available,
    occupancyRate: Math.round((occupied / state.beds.length) * 100),
    pendingApplications,
    unansweredMessages: unanswered,
    pendingDeposits,
    upcomingArrivals: upcomingArrivals.length,
    upcomingDepartures: upcomingDepartures.length,
    expiringContracts: expiringContracts.length,
    openMaintenance,
    monthRentExpected,
    monthRentReceived,
    arrivalList: upcomingArrivals,
    departureList: upcomingDepartures,
    expiringList: expiringContracts,
  };
}

export function rangesOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string,
) {
  const startA = parseISO(aStart);
  const endA = parseISO(aEnd);
  const startB = parseISO(bStart);
  const endB = parseISO(bEnd);
  return startA <= endB && startB <= endA;
}

export function bedHasConflict(
  reservations: Reservation[],
  bedId: string,
  startDate: string,
  endDate: string,
  ignoreId?: string,
) {
  return reservations.some(
    (r) =>
      r.bedId === bedId &&
      r.id !== ignoreId &&
      (r.status === "confirmed" || r.status === "pending") &&
      rangesOverlap(r.startDate, r.endDate, startDate, endDate),
  );
}

export function findAvailableBeds(
  state: ResidenceState,
  opts: {
    startDate: string;
    endDate: string;
    roomType?: RoomType;
  },
) {
  return state.beds.filter((bed) => {
    if (bed.status === "maintenance") return false;
    const room = state.rooms.find((r) => r.id === bed.roomId);
    if (!room) return false;
    if (opts.roomType && room.type !== opts.roomType) return false;
    if (bedHasConflict(state.reservations, bed.id, opts.startDate, opts.endDate)) {
      return false;
    }
    const resident = state.residents.find((r) => r.bedId === bed.id && r.status !== "alumni");
    if (resident) {
      if (rangesOverlap(resident.moveIn, resident.moveOut, opts.startDate, opts.endDate)) {
        return false;
      }
    }
    return true;
  });
}

export function getBedContext(state: ResidenceState, bedId: string) {
  const bed = state.beds.find((b) => b.id === bedId);
  if (!bed) return null;
  const room = state.rooms.find((r) => r.id === bed.roomId);
  const apartment = state.apartments.find((a) => a.id === room?.apartmentId);
  const resident = state.residents.find((r) => r.id === bed.residentId);
  const reservations = state.reservations.filter((r) => r.bedId === bedId);
  return { bed, room, apartment, resident, reservations };
}

export function apartmentOccupancy(state: ResidenceState) {
  return state.apartments.map((apartment) => {
    const rooms = state.rooms.filter((r) => r.apartmentId === apartment.id);
    const beds = state.beds.filter((b) => rooms.some((r) => r.id === b.roomId));
    const occupied = beds.filter((b) => b.status === "occupied").length;
    return {
      apartment,
      rooms,
      beds,
      occupied,
      total: beds.length,
    };
  });
}

export function paymentStatusForResident(state: ResidenceState, residentId: string) {
  const items = state.payments.filter((p) => p.residentId === residentId);
  if (items.some((p) => p.status === "overdue")) return "overdue" as const;
  if (items.some((p) => p.status === "pending")) return "pending" as const;
  if (items.length === 0) return "none" as const;
  return "paid" as const;
}

export function applicationStatusLabel(status: ApplicationStatus, locale: "it" | "en") {
  const map: Record<ApplicationStatus, { it: string; en: string }> = {
    new_inquiry: { it: "Nuova richiesta", en: "New inquiry" },
    availability_review: { it: "Verifica disponibilità", en: "Availability review" },
    offer_sent: { it: "Offerta inviata", en: "Offer sent" },
    offer_accepted: { it: "Offerta accettata", en: "Offer accepted" },
    documents_pending: { it: "Documenti in attesa", en: "Documents pending" },
    deposit_pending: { it: "Deposito in attesa", en: "Deposit pending" },
    contract_ready: { it: "Contratto pronto", en: "Contract ready" },
    confirmed: { it: "Confermato", en: "Confirmed" },
    checked_in: { it: "Check-in", en: "Checked in" },
    rejected: { it: "Rifiutato", en: "Rejected" },
    withdrawn: { it: "Ritirato", en: "Withdrawn" },
  };
  return map[status][locale];
}

export function nextDays(from: Date, days: number) {
  return Array.from({ length: days }, (_, i) => addDays(from, i));
}

export type BedDayStatus =
  | "occupied"
  | "available"
  | "reserved"
  | "pending"
  | "maintenance"
  | "departing";

const DEPARTURE_WINDOW_DAYS = 14;

export function isBedOccupiedOnDate(
  state: ResidenceState,
  bed: Bed,
  date: Date,
): BedDayStatus {
  if (bed.status === "maintenance") return "maintenance";

  const resident = state.residents.find(
    (r) => r.bedId === bed.id && r.status !== "alumni",
  );
  if (
    resident &&
    isWithinInterval(date, {
      start: parseISO(resident.moveIn),
      end: parseISO(resident.moveOut),
    })
  ) {
    const daysToOut = differenceInCalendarDays(parseISO(resident.moveOut), date);
    if (daysToOut >= 0 && daysToOut <= DEPARTURE_WINDOW_DAYS) {
      return "departing";
    }
    return "occupied";
  }
  const reservation = state.reservations.find(
    (r) =>
      r.bedId === bed.id &&
      (r.status === "confirmed" || r.status === "pending") &&
      isWithinInterval(date, {
        start: parseISO(r.startDate),
        end: parseISO(r.endDate),
      }),
  );
  if (reservation) {
    return reservation.status === "confirmed" ? "reserved" : "pending";
  }
  return "available";
}

export function occupancyMetricsOnDate(state: ResidenceState, date: Date) {
  const counts = {
    total: state.beds.length,
    occupied: 0,
    available: 0,
    reserved: 0,
    pending: 0,
    maintenance: 0,
    departing: 0,
  };
  for (const bed of state.beds) {
    const status = isBedOccupiedOnDate(state, bed, date);
    if (status === "occupied" || status === "departing") counts.occupied += 1;
    if (status === "available") counts.available += 1;
    if (status === "reserved" || status === "pending") counts.reserved += 1;
    if (status === "pending") counts.pending += 1;
    if (status === "maintenance") counts.maintenance += 1;
    if (status === "departing") counts.departing += 1;
  }
  const occupancyRate = counts.total
    ? Math.round((counts.occupied / counts.total) * 100)
    : 0;

  const day = startOfDay(date);
  const upcomingArrivals = state.reservations.filter((r) => {
    if (r.status === "cancelled" || r.status === "expired") return false;
    const start = parseISO(r.startDate);
    return (
      !isBefore(start, day) && differenceInCalendarDays(start, day) <= 45
    );
  });
  const upcomingDepartures = state.residents.filter((r) => {
    const end = parseISO(r.moveOut);
    return (
      (r.status === "active" || r.status === "leaving") &&
      !isBefore(end, day) &&
      differenceInCalendarDays(end, day) <= 60
    );
  });

  return {
    ...counts,
    occupancyRate,
    upcomingArrivals: upcomingArrivals.length,
    upcomingDepartures: upcomingDepartures.length,
    arrivalList: upcomingArrivals,
    departureList: upcomingDepartures,
  };
}

export type ApartmentMapKind = "type1" | "type2";

export function apartmentMapKind(
  state: ResidenceState,
  apartmentId: string,
): ApartmentMapKind {
  const rooms = state.rooms.filter((r) => r.apartmentId === apartmentId);
  return rooms.some((r) => r.type === "twin") ? "type2" : "type1";
}

export function apartmentMapSnapshot(state: ResidenceState, date: Date) {
  return [...state.apartments]
    .sort((a, b) => a.code.localeCompare(b.code))
    .map((apartment) => {
      const rooms = state.rooms
        .filter((r) => r.apartmentId === apartment.id)
        .sort((a, b) => a.code.localeCompare(b.code));
      const roomBlocks = rooms.map((room) => {
        const beds = state.beds
          .filter((b) => b.roomId === room.id)
          .sort((a, b) => a.code.localeCompare(b.code))
          .map((bed) => {
            const status = isBedOccupiedOnDate(state, bed, date);
            const resident =
              state.residents.find(
                (r) => r.bedId === bed.id && r.status !== "alumni",
              ) ??
              (bed.residentId
                ? state.residents.find((r) => r.id === bed.residentId)
                : undefined);
            const activeReservation = state.reservations.find(
              (r) =>
                r.bedId === bed.id &&
                (r.status === "confirmed" || r.status === "pending") &&
                isWithinInterval(date, {
                  start: parseISO(r.startDate),
                  end: parseISO(r.endDate),
                }),
            );
            return { bed, status, resident, activeReservation };
          });
        return { room, beds };
      });
      const flatBeds = roomBlocks.flatMap((rb) => rb.beds);
      const occupiedCount = flatBeds.filter(
        (b) => b.status === "occupied" || b.status === "departing",
      ).length;
      return {
        apartment,
        kind: apartmentMapKind(state, apartment.id),
        rooms: roomBlocks,
        beds: flatBeds,
        occupied: occupiedCount,
        total: flatBeds.length,
      };
    });
}

export function draftAiReply(opts: {
  locale: "it" | "en";
  name: string;
  subject: string;
  channel: string;
}) {
  if (opts.locale === "it") {
    return `Buongiorno ${opts.name},\n\nGrazie per il messaggio riguardo «${opts.subject}». Abbiamo preso in carico la richiesta e ti aggiorniamo a breve con le informazioni disponibili per Via Marconi.\n\nCordiali saluti,\nSegreteria Via Marconi\nRavimm S.p.A.`;
  }
  return `Hello ${opts.name},\n\nThank you for your message about “${opts.subject}”. We have received your request via ${opts.channel} and will follow up shortly with availability details for Via Marconi.\n\nKind regards,\nVia Marconi Secretariat\nRavimm S.p.A.`;
}

export function draftDailyBriefing(state: ResidenceState, locale: "it" | "en") {
  const m = selectOverviewMetrics(state);
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  if (locale === "it") {
    return `Oggi a Via Marconi: occupazione ${m.occupied}/${m.totalBeds} (${m.occupancyRate}%). ${plural(m.pendingApplications, "candidatura", "candidature")} in pipeline, ${plural(m.unansweredMessages, "messaggio non letto", "messaggi non letti")}, ${plural(m.openMaintenance, "manutenzione aperta", "manutenzioni aperte")}. Priorità: ${plural(m.pendingDeposits, "deposito in attesa", "depositi in attesa")} e ${plural(m.upcomingArrivals, "arrivo imminente", "arrivi imminenti")}.`;
  }
  return `Today at Via Marconi: occupancy ${m.occupied}/${m.totalBeds} (${m.occupancyRate}%). ${plural(m.pendingApplications, "application", "applications")} in pipeline, ${plural(m.unansweredMessages, "unread message", "unread messages")}, ${plural(m.openMaintenance, "open maintenance ticket", "open maintenance tickets")}. Priorities: ${plural(m.pendingDeposits, "pending deposit", "pending deposits")} and ${plural(m.upcomingArrivals, "upcoming arrival", "upcoming arrivals")}.`;
}

export function suggestBedsForApplication(
  state: ResidenceState,
  applicationId: string,
) {
  const app = state.applications.find((a) => a.id === applicationId);
  if (!app) return [];
  return findAvailableBeds(state, {
    startDate: app.preferredMoveIn,
    endDate: app.preferredMoveOut,
    roomType: app.preferredRoomType,
  }).slice(0, 5);
}

/** Whether the resident's current bed is free from the present move-out until the proposed end. */
export function stayExtensionSlot(
  state: ResidenceState,
  residentId: string,
  proposedEnd: string,
): "free" | "conflict" | "within" | "unknown" {
  const resident = state.residents.find((r) => r.id === residentId);
  if (!resident) return "unknown";
  if (proposedEnd <= resident.moveOut) return "within";
  const otherResident = state.residents.some(
    (r) =>
      r.id !== resident.id &&
      r.bedId === resident.bedId &&
      r.status !== "alumni" &&
      rangesOverlap(r.moveIn, r.moveOut, resident.moveOut, proposedEnd),
  );
  const reservationHit = state.reservations.some(
    (r) =>
      r.bedId === resident.bedId &&
      r.residentId !== resident.id &&
      (r.status === "confirmed" || r.status === "pending") &&
      rangesOverlap(r.startDate, r.endDate, resident.moveOut, proposedEnd),
  );
  return otherResident || reservationHit ? "conflict" : "free";
}

export function isDateInRange(date: Date, start: string, end: string) {
  return (
    !isBefore(date, parseISO(start)) &&
    !isAfter(date, parseISO(end))
  );
}
