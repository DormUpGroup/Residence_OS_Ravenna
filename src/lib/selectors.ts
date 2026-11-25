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

export function selectOverviewMetrics(state: ResidenceState) {
  const today = startOfDay(new Date("2025-11-25"));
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
        p.paidAt.startsWith("2025-11"),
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

export function isBedOccupiedOnDate(
  state: ResidenceState,
  bed: Bed,
  date: Date,
) {
  if (bed.status === "maintenance") return "maintenance" as const;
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
    return "occupied" as const;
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
    return reservation.status === "confirmed" ? ("reserved" as const) : ("pending" as const);
  }
  return "available" as const;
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
  if (locale === "it") {
    return `Oggi a Via Marconi: occupazione ${m.occupied}/${m.totalBeds} (${m.occupancyRate}%). ${m.pendingApplications} candidature in pipeline, ${m.unansweredMessages} messaggi non letti, ${m.openMaintenance} manutenzioni aperte. Priorità: ${m.pendingDeposits} depositi in attesa e ${m.upcomingArrivals} arrivi imminenti.`;
  }
  return `Today at Via Marconi: occupancy ${m.occupied}/${m.totalBeds} (${m.occupancyRate}%). ${m.pendingApplications} applications in pipeline, ${m.unansweredMessages} unread messages, ${m.openMaintenance} open maintenance tickets. Priorities: ${m.pendingDeposits} pending deposits and ${m.upcomingArrivals} upcoming arrivals.`;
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
