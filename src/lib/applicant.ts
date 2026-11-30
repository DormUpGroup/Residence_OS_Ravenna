import type {
  Applicant,
  Application,
  ApplicationStatus,
  DocumentRecord,
  DocumentRequirementKey,
  DocumentReviewStatus,
  Locale,
  ResidenceState,
} from "@/lib/types";
import { APPLICATION_PIPELINE } from "@/lib/types";
import { DOCUMENT_TYPES } from "@/lib/document-types";
import { getBedContext } from "@/lib/selectors";

const EU_EEA = new Set([
  "AT",
  "BE",
  "BG",
  "HR",
  "CY",
  "CZ",
  "DK",
  "EE",
  "FI",
  "FR",
  "DE",
  "GR",
  "HU",
  "IE",
  "IT",
  "LV",
  "LT",
  "LU",
  "MT",
  "NL",
  "PL",
  "PT",
  "RO",
  "SK",
  "SI",
  "ES",
  "SE",
  "IS",
  "LI",
  "NO",
  "CH",
]);

export type DocumentRequirement = {
  key: DocumentRequirementKey;
  category: DocumentRecord["category"];
  title: { it: string; en: string };
};

/** Documents every applicant checklist can ask for (proof of funds is tracked but not asked by default). */
export const DOCUMENT_REQUIREMENTS: DocumentRequirement[] = DOCUMENT_TYPES.filter(
  (d) => d.key !== "proof_of_funds",
).map((d) => ({ key: d.key, category: d.category, title: d.label }));

export function requirementsForApplicant(applicant: Applicant): DocumentRequirement[] {
  return DOCUMENT_REQUIREMENTS.filter((req) => {
    if (req.key === "enrollment") return applicant.profileType === "student";
    if (req.key === "visa") return !EU_EEA.has(applicant.nationality.toUpperCase());
    return true;
  });
}

export function normalizeDocStatus(
  status?: DocumentReviewStatus,
): "required" | "submitted" | "under_review" | "approved" | "rejected" {
  if (!status || status === "required") return "required";
  if (status === "submitted") return "submitted";
  if (status === "under_review" || status === "pending") return "under_review";
  if (status === "approved") return "approved";
  return "rejected";
}

export function getApplicantDocumentChecklist(
  state: ResidenceState,
  applicantId: string,
) {
  const applicant = state.applicants.find((a) => a.id === applicantId);
  if (!applicant) return [];
  const requirements = requirementsForApplicant(applicant);
  const docs = state.documents.filter(
    (d) => d.ownerType === "applicant" && d.ownerId === applicantId,
  );

  return requirements.map((requirement) => {
    const document =
      docs.find((d) => d.requirementKey === requirement.key) ??
      docs.find((d) =>
        d.title.toLowerCase().includes(requirement.key.replace("_", " ")),
      );
    return {
      requirement,
      document,
      status: normalizeDocStatus(document?.reviewStatus),
    };
  });
}

export function applicantDocsApproved(state: ResidenceState, applicantId: string) {
  const checklist = getApplicantDocumentChecklist(state, applicantId);
  return checklist.length > 0 && checklist.every((item) => item.status === "approved");
}

export function getActiveApplication(state: ResidenceState, applicantId: string) {
  return state.applications.find((a) => a.applicantId === applicantId);
}

export function getOfferContext(state: ResidenceState, application?: Application) {
  if (!application?.assignedBedId) return null;
  const ctx = getBedContext(state, application.assignedBedId);
  if (!ctx?.bed || !ctx.room || !ctx.apartment) return null;
  const reservation = state.reservations.find(
    (r) =>
      r.applicantId === application.applicantId &&
      r.bedId === application.assignedBedId &&
      r.status !== "cancelled" &&
      r.status !== "expired",
  );
  return {
    bed: ctx.bed,
    room: ctx.room,
    apartment: ctx.apartment,
    reservation,
    monthlyRent: ctx.room.monthlyRent,
    deposit: ctx.room.monthlyRent,
    startDate: reservation?.startDate ?? application.preferredMoveIn,
    endDate: reservation?.endDate ?? application.preferredMoveOut,
  };
}

export function getApplicantDeposit(state: ResidenceState, applicantId: string) {
  return state.payments.find(
    (p) => p.applicantId === applicantId && p.type === "deposit",
  );
}

export function getApplicantContract(state: ResidenceState, applicantId: string) {
  const byApplicant = state.contracts.find((c) => c.applicantId === applicantId);
  if (byApplicant) return byApplicant;
  const resident = state.residents.find((r) => r.applicantId === applicantId);
  if (!resident) return null;
  return state.contracts.find((c) => c.residentId === resident.id) ?? null;
}

export function getApplicantConversation(state: ResidenceState, applicantId: string) {
  const list = state.conversations
    .filter(
      (c) => c.participantType === "applicant" && c.participantId === applicantId,
    )
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return list[0];
}

export function pipelineProgress(status: ApplicationStatus) {
  const idx = APPLICATION_PIPELINE.indexOf(status);
  if (idx < 0) return { index: 0, total: APPLICATION_PIPELINE.length, pct: 0 };
  return {
    index: idx,
    total: APPLICATION_PIPELINE.length,
    pct: Math.round((idx / (APPLICATION_PIPELINE.length - 1)) * 100),
  };
}

export type ApplicantNextAction = {
  key:
    | "wait_review"
    | "review_offer"
    | "upload_documents"
    | "pay_deposit"
    | "acknowledge_contract"
    | "prepare_arrival"
    | "checked_in"
    | "closed";
  href: string;
  label: { it: string; en: string };
};

export function nextApplicantAction(
  status: ApplicationStatus,
): ApplicantNextAction {
  switch (status) {
    case "offer_sent":
      return {
        key: "review_offer",
        href: "/applicant/offer",
        label: {
          it: "Rivedi e rispondi all'offerta",
          en: "Review and respond to the offer",
        },
      };
    case "offer_accepted":
    case "documents_pending":
      return {
        key: "upload_documents",
        href: "/applicant/documents",
        label: {
          it: "Carica i documenti richiesti",
          en: "Upload the required documents",
        },
      };
    case "deposit_pending":
      return {
        key: "pay_deposit",
        href: "/applicant/payments",
        label: {
          it: "Invia la prova del deposito",
          en: "Submit deposit payment proof",
        },
      };
    case "contract_ready":
      return {
        key: "acknowledge_contract",
        href: "/applicant/contract",
        label: {
          it: "Rivedi e conferma il contratto",
          en: "Review and acknowledge the contract",
        },
      };
    case "confirmed":
      return {
        key: "prepare_arrival",
        href: "/applicant/arrival",
        label: {
          it: "Prepara il check-in",
          en: "Prepare for check-in",
        },
      };
    case "checked_in":
      return {
        key: "checked_in",
        href: "/resident",
        label: {
          it: "Apri il portale residente",
          en: "Open the resident portal",
        },
      };
    case "rejected":
    case "withdrawn":
      return {
        key: "closed",
        href: "/applicant/messages",
        label: {
          it: "Contatta la segreteria",
          en: "Contact the secretariat",
        },
      };
    default:
      return {
        key: "wait_review",
        href: "/applicant/messages",
        label: {
          it: "Attendi aggiornamenti dalla gestione",
          en: "Wait for updates from management",
        },
      };
  }
}

export function includedServices(locale: Locale) {
  if (locale === "it") {
    return [
      "Utenze base incluse",
      "Wi-Fi in appartamento",
      "Accesso lavanderia (Satispay / POS)",
      "Badge elettronico + chiave fisica",
      "Supporto segreteria Lun–Ven 09:00–14:00",
    ];
  }
  return [
    "Basic utilities included",
    "In-apartment Wi-Fi",
    "Laundry access (Satispay / card)",
    "Electronic badge + physical key",
    "Secretariat support Mon–Fri 09:00–14:00",
  ];
}

export function offerConditions(locale: Locale) {
  if (locale === "it") {
    return [
      "Offerta valida 5 giorni dalla data di invio.",
      "Il deposito è pari a una mensilità e va versato tramite bonifico.",
      "Il contratto diventa disponibile dopo verifica del deposito.",
    ];
  }
  return [
    "Offer valid for 5 days from send date.",
    "Deposit equals one month’s rent and is paid by bank transfer.",
    "Contract becomes available after deposit verification.",
  ];
}

export type DocChecklistStatus = "uploaded" | "under_review" | "missing";

export type ApplicationDocItem = {
  key: DocumentRequirementKey;
  status: DocChecklistStatus;
  /** The file on record for this type, when one exists. */
  document?: DocumentRecord;
};

/**
 * What staff see for one application: every document type being tracked for it, either
 * still outstanding (`missingDocuments`) or already on file. A file that was rejected counts
 * as missing again; a file awaiting review is "under review"; an approved one is "uploaded".
 */
export function getApplicationDocChecklist(
  documents: DocumentRecord[],
  application: Application,
): ApplicationDocItem[] {
  const docs = documents.filter(
    (d) =>
      d.ownerType === "applicant" &&
      d.ownerId === application.applicantId &&
      d.requirementKey,
  );
  const tracked = new Set<DocumentRequirementKey>(application.missingDocuments);
  for (const d of docs) if (d.requirementKey) tracked.add(d.requirementKey);

  // DOCUMENT_TYPES is already in canonical order.
  return DOCUMENT_TYPES.filter((type) => tracked.has(type.key)).map(({ key }) => {
    const document = docs.find((d) => d.requirementKey === key);
    let status: DocChecklistStatus;
    if (!document || document.reviewStatus === "rejected" || document.reviewStatus === "required") {
      status = "missing";
    } else if (document.reviewStatus === "approved") {
      status = "uploaded";
    } else {
      status = "under_review";
    }
    return { key, status, document };
  });
}

export function summarizeDocChecklist(items: ApplicationDocItem[]) {
  const missing = items.filter((i) => i.status === "missing");
  return { total: items.length, missing: missing.length, missingKeys: missing.map((i) => i.key) };
}

export type ApartmentMate = {
  bedCode: string;
  /** Resident stays during the applicant's period: "Marta R."; reserved: no name is shown. */
  kind: "resident" | "reserved" | "free";
  name?: string;
  detail?: string;
  until?: string;
};

/**
 * Who shares the apartment with the offered bed during the applicant's stay. Residents are shown
 * by first name and last initial; a bed reserved for another applicant is shown without a name.
 */
export function getApartmentMates(
  state: ResidenceState,
  offer: NonNullable<ReturnType<typeof getOfferContext>>,
  applicantId: string,
): ApartmentMate[] {
  const roomIds = new Set(
    state.rooms.filter((r) => r.apartmentId === offer.apartment.id).map((r) => r.id),
  );
  const overlaps = (start: string, end: string) => start <= offer.endDate && end >= offer.startDate;
  return state.beds
    .filter((b) => roomIds.has(b.roomId) && b.id !== offer.bed.id)
    .sort((a, b) => a.code.localeCompare(b.code))
    .map((bed): ApartmentMate => {
      const resident = state.residents.find(
        (r) => r.bedId === bed.id && r.status !== "alumni" && overlaps(r.moveIn, r.moveOut),
      );
      if (resident) {
        return {
          bedCode: bed.code,
          kind: "resident",
          name: `${resident.firstName} ${resident.lastName.charAt(0)}.`,
          detail: [resident.profileType, resident.nationality].filter(Boolean).join(" · "),
          until: resident.moveOut,
        };
      }
      const reserved = state.reservations.some(
        (r) =>
          r.bedId === bed.id &&
          r.applicantId !== applicantId &&
          (r.status === "confirmed" || r.status === "pending") &&
          overlaps(r.startDate, r.endDate),
      );
      return { bedCode: bed.code, kind: reserved ? "reserved" : "free" };
    });
}
