import type { Locale, MaintenanceCategory, RoomType } from "@/lib/types";

/** Fixed WordPress inquiry used by the integration simulator. */
export const ERASMUS_INQUIRY =
  "Hello, I'm an Erasmus student coming to Ravenna in February. I'm looking for a single room until June. Do you have anything available?";

export const EMAIL_INQUIRY =
  "Good morning, I would like a single room from September until June. Could you confirm whether you received my enrollment certificate?";

export const WEBSITE_APPLICANT_EMAIL = "lea.hoffmann@erasmus.demo";
export const EMAIL_APPLICANT_EMAIL = "noah.berg@demo.mail";

export type InquiryExtraction = {
  language: Locale;
  profileType: "student" | "professional" | null;
  program: string | null;
  roomType: RoomType | null;
  moveIn: string | null;
  moveOut: string | null;
  city: string | null;
  summary: { it: string; en: string };
};

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function lastDay(year: number, month: number) {
  return new Date(year, month, 0).getDate();
}

/** month numbers are 1–12. End month before start month rolls into the next year. */
export function stayFromMonths(now: Date, startMonth: number, endMonth: number) {
  let year = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  if (startMonth < currentMonth) year += 1;
  const endYear = endMonth < startMonth ? year + 1 : year;
  const moveIn = `${year}-${pad(startMonth)}-01`;
  const moveOut = `${endYear}-${pad(endMonth)}-${pad(lastDay(endYear, endMonth))}`;
  return { moveIn, moveOut };
}

const MONTHS: Array<{ month: number; pattern: RegExp }> = [
  { month: 1, pattern: /\b(january|gennaio)\b/i },
  { month: 2, pattern: /\b(february|febbraio)\b/i },
  { month: 3, pattern: /\b(march|marzo)\b/i },
  { month: 4, pattern: /\b(april|aprile)\b/i },
  { month: 5, pattern: /\b(may|maggio)\b/i },
  { month: 6, pattern: /\b(june|giugno)\b/i },
  { month: 7, pattern: /\b(july|luglio)\b/i },
  { month: 8, pattern: /\b(august|agosto)\b/i },
  { month: 9, pattern: /\b(september|settembre)\b/i },
  { month: 10, pattern: /\b(october|ottobre)\b/i },
  { month: 11, pattern: /\b(november|novembre)\b/i },
  { month: 12, pattern: /\b(december|dicembre)\b/i },
];

export function detectLanguage(text: string): Locale {
  const itHits = (
    text.match(
      /\b(ciao|buongiorno|buonasera|cerco|camera|disponibil\w*|fino|studente|vorrei|segreteria|alloggio|grazie)\b/gi,
    ) ?? []
  ).length;
  const enHits = (
    text.match(
      /\b(hello|hi|looking|room|available|until|student|would|please|morning|coming|anything)\b/gi,
    ) ?? []
  ).length;
  return itHits > enHits ? "it" : "en";
}

export function extractInquiry(text: string, now = new Date()): InquiryExtraction {
  const language = detectLanguage(text);
  const profileType = /erasmus|student|studente|universit/i.test(text)
    ? "student"
    : /professional|lavor|professionist/i.test(text)
      ? "professional"
      : null;
  const program = /erasmus/i.test(text) ? "Erasmus" : null;
  const roomType: RoomType | null = /twin|double|doppia|condivis/i.test(text)
    ? "twin"
    : /single|singol[ao]|camera singola/i.test(text)
      ? "single"
      : null;
  const found = MONTHS.filter((m) => m.pattern.test(text)).map((m) => m.month);
  let moveIn: string | null = null;
  let moveOut: string | null = null;
  if (found.length >= 1) {
    const start = found[0];
    const end = found.length >= 2 ? found[found.length - 1] : start;
    const stay = stayFromMonths(now, start, end === start ? start : end);
    moveIn = stay.moveIn;
    moveOut = found.length >= 2 ? stay.moveOut : null;
  }
  const city = /ravenna/i.test(text) ? "Ravenna" : null;
  const roomLabel = roomType === "single" ? "singola" : roomType === "twin" ? "doppia" : "non indicata";
  const roomLabelEn = roomType ?? "unspecified";
  const summary = {
    it: `Lingua ${language === "it" ? "italiana" : "inglese"}. Profilo ${profileType === "student" ? "studente" : profileType === "professional" ? "professionista" : "non indicato"}${program ? ` (${program})` : ""}. Camera ${roomLabel}. ${city ? `Città: ${city}. ` : ""}${moveIn ? `Ingresso ${moveIn}` : "Ingresso non indicato"}${moveOut ? `, uscita ${moveOut}` : ""}.`,
    en: `Language ${language === "it" ? "Italian" : "English"}. Profile ${profileType ?? "unspecified"}${program ? ` (${program})` : ""}. Room ${roomLabelEn}. ${city ? `City: ${city}. ` : ""}${moveIn ? `Move-in ${moveIn}` : "Move-in not stated"}${moveOut ? `, move-out ${moveOut}` : ""}.`,
  };
  return { language, profileType, program, roomType, moveIn, moveOut, city, summary };
}

export function classifyMaintenance(
  text: string,
  fallback?: string,
): { category: MaintenanceCategory; label: { it: string; en: string } } {
  const source = `${fallback ?? ""} ${text}`;
  if (/riscald|heating|calorifer|condizion|termosifon/i.test(source)) {
    return {
      category: "heating_ac",
      label: {
        it: "Riscaldamento / climatizzazione",
        en: "Heating / air conditioning",
      },
    };
  }
  if (/idraulic|plumb|acqua|water|perdita|leak/i.test(source)) {
    return { category: "plumbing", label: { it: "Idraulica", en: "Plumbing" } };
  }
  if (/wifi|wi-fi|internet|rete/i.test(source)) {
    return { category: "internet", label: { it: "Internet", en: "Internet" } };
  }
  if (/elettr|electric|luce|power/i.test(source)) {
    return { category: "electricity", label: { it: "Elettricità", en: "Electricity" } };
  }
  if (/badge|chiav|key|access/i.test(source)) {
    return { category: "access_keys", label: { it: "Badge e chiavi", en: "Badge and keys" } };
  }
  if (/lavand|laundry/i.test(source)) {
    return { category: "laundry", label: { it: "Lavanderia", en: "Laundry" } };
  }
  return {
    category: "other",
    label: { it: "Manutenzione generica", en: "General maintenance" },
  };
}

export function draftAccommodationReply(opts: {
  locale: Locale;
  name: string;
  available: boolean;
  bedLabel?: string;
  rentLabel?: string;
  moveIn?: string;
  moveOut?: string;
  roomType?: RoomType | null;
}) {
  const room =
    opts.roomType === "twin"
      ? opts.locale === "it"
        ? "doppia"
        : "twin"
      : opts.locale === "it"
        ? "singola"
        : "single";
  if (!opts.available || !opts.bedLabel) {
    if (opts.locale === "it") {
      return `Buongiorno ${opts.name},\n\nper le date richieste non risulta una camera ${room} libera nell'inventario attuale di Via Marconi. Posso proporti un altro periodo oppure una tipologia diversa, se ti interessa.\n\nCordiali saluti,\nSegreteria Via Marconi\nRavimm S.p.A.`;
    }
    return `Hello ${opts.name},\n\nwe do not currently have a free ${room} room for the dates you asked about at Via Marconi. We can look at different dates or another room type if that helps.\n\nKind regards,\nVia Marconi Secretariat\nRavimm S.p.A.`;
  }
  const period =
    opts.moveIn && opts.moveOut ? `${opts.moveIn} → ${opts.moveOut}` : "";
  if (opts.locale === "it") {
    return `Buongiorno ${opts.name},\n\nabbiamo una camera ${room} disponibile${period ? ` per il periodo ${period}` : ""}: ${opts.bedLabel}${opts.rentLabel ? `, canone ${opts.rentLabel} al mese` : ""}. Se confermi, ti inviamo l'offerta formale di alloggio.\n\nCordiali saluti,\nSegreteria Via Marconi\nRavimm S.p.A.`;
  }
  return `Hello ${opts.name},\n\nwe have a ${room} room available${period ? ` for ${period}` : ""}: ${opts.bedLabel}${opts.rentLabel ? `, rent ${opts.rentLabel} per month` : ""}. If you would like it, we will send the formal accommodation offer.\n\nKind regards,\nVia Marconi Secretariat\nRavimm S.p.A.`;
}

export function draftSentOfferMessage(opts: {
  locale: Locale;
  name: string;
  bedLabel: string;
  rentLabel: string;
  moveIn: string;
  moveOut: string;
}) {
  if (opts.locale === "it") {
    return `Buongiorno ${opts.name},\n\nti inviamo l'offerta di alloggio per ${opts.bedLabel}, dal ${opts.moveIn} al ${opts.moveOut}. Canone mensile: ${opts.rentLabel}. Puoi accettarla dal portale candidati.\n\nCordiali saluti,\nSegreteria Via Marconi\nRavimm S.p.A.`;
  }
  return `Hello ${opts.name},\n\nwe are sending an accommodation offer for ${opts.bedLabel}, from ${opts.moveIn} to ${opts.moveOut}. Monthly rent: ${opts.rentLabel}. You can accept it in the applicant portal.\n\nKind regards,\nVia Marconi Secretariat\nRavimm S.p.A.`;
}

export function draftMissingDocumentReminder(opts: {
  locale: Locale;
  name: string;
  documents: string[];
}) {
  const list = opts.documents.join(", ");
  if (opts.locale === "it") {
    return `Buongiorno ${opts.name},\n\nper completare la pratica mancano ancora: ${list}. Puoi caricare i file dimostrativi dal portale candidati.\n\nCordiali saluti,\nSegreteria Via Marconi`;
  }
  return `Hello ${opts.name},\n\nwe still need the following documents: ${list}. You can upload the demonstration files from the applicant portal.\n\nKind regards,\nVia Marconi Secretariat`;
}

export function residentInquiryBody(locale: Locale) {
  if (locale === "it") {
    return "Buongiorno, posso passare in segreteria domani mattina per il badge?";
  }
  return "Hello, could I stop by the secretariat tomorrow morning about my access badge?";
}
