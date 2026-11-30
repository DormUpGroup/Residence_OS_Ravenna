import type { Locale, StayReason } from "@/lib/types";

type Pair = { it: string; en: string };

const STATUS: Record<string, Pair> = {
  pending: { it: "In attesa", en: "Pending" },
  paid: { it: "Pagato", en: "Paid" },
  overdue: { it: "Scaduto", en: "Overdue" },
  cancelled: { it: "Annullato", en: "Cancelled" },
  proof_submitted: { it: "Prova inviata", en: "Proof submitted" },
  approved: { it: "Approvato", en: "Approved" },
  rejected: { it: "Rifiutato", en: "Rejected" },
  active: { it: "Attivo", en: "Active" },
  leaving: { it: "In partenza", en: "Leaving" },
  alumni: { it: "Ex residente", en: "Alumni" },
  draft: { it: "Bozza", en: "Draft" },
  ending_soon: { it: "In scadenza", en: "Ending soon" },
  ended: { it: "Concluso", en: "Ended" },
  renewal_requested: { it: "Rinnovo richiesto", en: "Renewal requested" },
};

const PAYMENT_TYPE: Record<string, Pair> = {
  rent: { it: "Affitto", en: "Rent" },
  deposit: { it: "Deposito", en: "Deposit" },
  laundry: { it: "Lavanderia", en: "Laundry" },
  other: { it: "Altro", en: "Other" },
};

const DOCUMENT_CATEGORY: Record<string, Pair> = {
  contract: { it: "Contratto", en: "Contract" },
  id: { it: "Documento d'identità", en: "ID document" },
  invoice: { it: "Fattura", en: "Invoice" },
  rules: { it: "Regolamento", en: "Rules" },
  handover: { it: "Verbale di consegna", en: "Handover" },
  receipt: { it: "Quietanza", en: "Receipt" },
  other: { it: "Altro", en: "Other" },
};

const ROOM_TYPE: Record<string, Pair> = {
  single: { it: "Singola", en: "Single" },
  twin: { it: "Doppia", en: "Twin" },
};

const STAY_CHANGE_TYPE: Record<string, Pair> = {
  extension: { it: "Estensione", en: "Extension" },
  departure: { it: "Partenza", en: "Departure" },
};

function pick(table: Record<string, Pair>, locale: Locale, value: string) {
  return table[value]?.[locale] ?? value.replaceAll("_", " ");
}

export const statusLabel = (locale: Locale, value: string) => pick(STATUS, locale, value);
export const paymentTypeLabel = (locale: Locale, value: string) => pick(PAYMENT_TYPE, locale, value);
export const documentCategoryLabel = (locale: Locale, value: string) =>
  pick(DOCUMENT_CATEGORY, locale, value);
export const roomTypeLabel = (locale: Locale, value: string) => pick(ROOM_TYPE, locale, value);
export const stayChangeTypeLabel = (locale: Locale, value: string) =>
  pick(STAY_CHANGE_TYPE, locale, value);

const STAY_REASON: Record<StayReason, Pair> = {
  study: { it: "Studio", en: "Study" },
  erasmus: { it: "Erasmus / scambio", en: "Erasmus / exchange" },
  work: { it: "Lavoro / tirocinio", en: "Work / internship" },
  other: { it: "Altro", en: "Other" },
};

/** Reason for the stay from the portal form ("Other" shows the applicant's own words). */
export function stayReasonLabel(locale: Locale, reason: StayReason, note?: string): string {
  if (reason === "other" && note) return note;
  return STAY_REASON[reason][locale];
}
