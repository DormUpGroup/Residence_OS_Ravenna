import type { ResidenceState } from "@/lib/types";

type ResidentContext = {
  resident: ResidenceState["residents"][number];
  bed: ResidenceState["beds"][number] | undefined;
  room: ResidenceState["rooms"][number] | undefined;
  apartment: ResidenceState["apartments"][number] | undefined;
  contract: ResidenceState["contracts"][number] | undefined;
  payments: ResidenceState["payments"];
  nextRent: ResidenceState["payments"][number] | undefined;
  deposit: ResidenceState["payments"][number] | undefined;
  outstanding: ResidenceState["payments"];
  outstandingBalance: number;
  maintenance: ResidenceState["maintenanceRequests"];
  activeMaintenance: ResidenceState["maintenanceRequests"][number] | undefined;
  announcements: ResidenceState["announcements"];
  documents: ResidenceState["documents"];
  conversations: ResidenceState["conversations"];
  stayChanges: ResidenceState["stayChangeRequests"];
};

const contextCache = new WeakMap<ResidenceState, ResidentContext | null>();

export function getActiveResidentContext(state: ResidenceState) {
  if (contextCache.has(state)) return contextCache.get(state) ?? null;
  const next = buildActiveResidentContext(state);
  contextCache.set(state, next);
  return next;
}

function buildActiveResidentContext(state: ResidenceState): ResidentContext | null {
  const resident = state.residents.find((r) => r.id === state.activeResidentId);
  if (!resident) return null;
  const bed = state.beds.find((b) => b.id === resident.bedId);
  const room = state.rooms.find((r) => r.id === bed?.roomId);
  const apartment = state.apartments.find((a) => a.id === room?.apartmentId);
  const contract = state.contracts.find(
    (c) => c.residentId === resident.id && c.status !== "ended",
  );
  const payments = state.payments
    .filter((p) => p.residentId === resident.id)
    .sort((a, b) => b.dueDate.localeCompare(a.dueDate));
  const nextRent = payments.find(
    (p) =>
      p.type === "rent" &&
      (p.status === "pending" || p.status === "overdue" || p.status === "proof_submitted"),
  );
  const deposit = payments.find((p) => p.type === "deposit");
  const outstanding = payments.filter(
    (p) =>
      p.status === "pending" || p.status === "overdue" || p.status === "proof_submitted",
  );
  const outstandingBalance = outstanding.reduce((sum, p) => sum + p.amount, 0);
  const maintenance = state.maintenanceRequests
    .filter((m) => m.residentId === resident.id)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const activeMaintenance = maintenance.find((m) =>
    ["submitted", "under_review", "assigned", "in_progress"].includes(m.status),
  );
  const announcements = state.announcements
    .filter(
      (a) =>
        a.published && (a.audience === "all" || a.audience === "residents"),
    )
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  const documents = state.documents
    .filter(
      (d) =>
        (d.ownerType === "resident" && d.ownerId === resident.id) ||
        d.ownerType === "property",
    )
    .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
  const conversations = state.conversations
    .filter(
      (c) => c.participantType === "resident" && c.participantId === resident.id,
    )
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const stayChanges = state.stayChangeRequests
    .filter((s) => s.residentId === resident.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return {
    resident,
    bed,
    room,
    apartment,
    contract,
    payments,
    nextRent,
    deposit,
    outstanding,
    outstandingBalance,
    maintenance,
    activeMaintenance,
    announcements,
    documents,
    conversations,
    stayChanges,
  };
}
