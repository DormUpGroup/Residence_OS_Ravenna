import type { DocumentRecord, DocumentRequirementKey, Locale } from "@/lib/types";

/**
 * The one list of document types an applicant can be asked for. Every place that names a
 * required document (seed data, store actions, applicant checklist, staff table and panel)
 * goes through these keys, so one document never appears under two names.
 */
export type DocumentType = {
  key: DocumentRequirementKey;
  /** Short code for compact displays. */
  code: string;
  label: { it: string; en: string };
  category: DocumentRecord["category"];
};

export const DOCUMENT_TYPES: readonly DocumentType[] = [
  {
    key: "passport",
    code: "ID",
    label: { it: "Passaporto o documento d'identità", en: "Passport or identity document" },
    category: "id",
  },
  {
    key: "codice_fiscale",
    code: "CF",
    label: { it: "Codice fiscale", en: "Italian tax code (codice fiscale)" },
    category: "other",
  },
  {
    key: "enrollment",
    code: "ENR",
    label: { it: "Iscrizione universitaria", en: "University enrollment" },
    category: "other",
  },
  {
    key: "proof_of_funds",
    code: "FUN",
    label: { it: "Prova di disponibilità economica", en: "Proof of funds" },
    category: "other",
  },
  {
    key: "guarantor",
    code: "GUA",
    label: { it: "Documentazione del garante", en: "Guarantor documentation" },
    category: "other",
  },
  {
    key: "visa",
    code: "VISA",
    label: { it: "Visto di studio / soggiorno", en: "Study / residence visa" },
    category: "id",
  },
];

const BY_KEY = new Map(DOCUMENT_TYPES.map((d) => [d.key, d]));
const ORDER = new Map(DOCUMENT_TYPES.map((d, i) => [d.key, i]));

export function getDocumentType(key: DocumentRequirementKey): DocumentType {
  const type = BY_KEY.get(key);
  if (!type) throw new Error(`Unknown document type: ${key}`);
  return type;
}

export function documentTypeLabel(locale: Locale, key: DocumentRequirementKey): string {
  return BY_KEY.get(key)?.label[locale] ?? key;
}

export function documentTypeCode(key: DocumentRequirementKey): string {
  return BY_KEY.get(key)?.code ?? key;
}

/** Position in the canonical list; use to sort checklists consistently. */
export function documentTypeOrder(key: DocumentRequirementKey): number {
  return ORDER.get(key) ?? Number.MAX_SAFE_INTEGER;
}
