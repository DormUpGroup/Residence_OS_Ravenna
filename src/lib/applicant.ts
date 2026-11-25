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

export const DOCUMENT_REQUIREMENTS: DocumentRequirement[] = [
  {
    key: "passport",
    category: "id",
    title: { it: "Passaporto o documento d'identità", en: "Passport or identity document" },
  },
  {
    key: "codice_fiscale",
    category: "other",
    title: { it: "Codice fiscale", en: "Italian tax code (codice fiscale)" },
  },
  {
    key: "enrollment",
    category: "other",
    title: { it: "Iscrizione universitaria", en: "University enrollment" },
  },
  {
    key: "guarantor",
    category: "other",
    title: { it: "Documentazione del garante", en: "Guarantor documentation" },
  },
  {
    key: "visa",
    category: "id",
    title: { it: "Visto di studio / soggiorno", en: "Study / residence visa" },
  },
];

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
      "Utenze base incluse (come da offerta dimostrativa)",
      "Wi-Fi in appartamento",
      "Accesso lavanderia (Satispay / POS)",
      "Badge elettronico + chiave fisica",
      "Supporto segreteria Lun–Ven 09:00–14:00",
    ];
  }
  return [
    "Basic utilities included (demo offer terms)",
    "In-apartment Wi-Fi",
    "Laundry access (Satispay / card)",
    "Electronic badge + physical key",
    "Secretariat support Mon–Fri 09:00–14:00",
  ];
}

export function offerConditions(locale: Locale) {
  if (locale === "it") {
    return [
      "Offerta valida 5 giorni dalla data di invio (demo).",
      "Il deposito è pari a una mensilità e va versato tramite bonifico.",
      "Il contratto diventa disponibile dopo verifica del deposito.",
      "Dati bancari e importi sono fittizi — solo prototipo.",
    ];
  }
  return [
    "Offer valid for 5 days from send date (demo).",
    "Deposit equals one month’s rent and is paid by bank transfer.",
    "Contract becomes available after deposit verification.",
    "Bank details and amounts are fictional — prototype only.",
  ];
}
