import type { PropertyMediaId } from "@/lib/property-media";
import type { Locale } from "@/lib/types";

export type GuideVisual =
  | { type: "photos"; mediaIds: PropertyMediaId[] }
  | { type: "icon"; icon: "laundry" };

export type GuideItem = {
  id: string;
  category: string;
  title: { it: string; en: string };
  body: { it: string; en: string };
  verified: boolean;
  keywords: string[];
  visual?: GuideVisual;
};

export const RESIDENCE_GUIDE: GuideItem[] = [
  {
    id: "secretariat",
    category: "contacts",
    title: {
      it: "Orari segreteria",
      en: "Secretariat opening hours",
    },
    body: {
      it: "La segreteria è aperta dal lunedì al venerdì, 09:00–14:00. Email viamarconi@ravimm.it · +39 393 4770225.",
      en: "The secretariat is open Monday–Friday, 09:00–14:00. Email viamarconi@ravimm.it · +39 393 4770225.",
    },
    verified: true,
    keywords: ["segreteria", "orari", "hours", "secretariat", "apertura"],
  },
  {
    id: "study-room",
    category: "facilities",
    title: { it: "Aula studio", en: "Study room" },
    body: {
      it: "Aula studio condivisa, con tavoli, negli spazi comuni della residenza.",
      en: "Shared study room with tables, in the residence common spaces.",
    },
    verified: true,
    keywords: ["aula", "studio", "study", "studiare"],
    visual: { type: "photos", mediaIds: ["study-room"] },
  },
  {
    id: "social-plaza",
    category: "facilities",
    title: { it: "Social plaza", en: "Social plaza" },
    body: {
      it: "Spazio comune interno con tavoli, per incontrarsi fuori dall'appartamento.",
      en: "Indoor common space with tables, for meeting outside the apartment.",
    },
    verified: true,
    keywords: ["social", "plaza", "piazza", "comune"],
    visual: { type: "photos", mediaIds: ["social-plaza"] },
  },
  {
    id: "lounge",
    category: "facilities",
    title: { it: "Soggiorno e lounge", en: "Living and lounge" },
    body: {
      it: "Seduta condivisa negli spazi comuni della residenza.",
      en: "Shared seating in the residence common spaces.",
    },
    verified: true,
    keywords: ["lounge", "soggiorno", "living", "divano"],
    visual: { type: "photos", mediaIds: ["lounge"] },
  },
  {
    id: "coffee",
    category: "facilities",
    title: { it: "Area caffè e pausa", en: "Coffee and break area" },
    body: {
      it: "Area caffè e pausa negli spazi comuni, con tavoli.",
      en: "Coffee and break area in the common spaces, with tables.",
    },
    verified: true,
    keywords: ["caffè", "caffe", "coffee", "pausa", "caffetteria"],
    visual: { type: "photos", mediaIds: ["coffee-area"] },
  },
  {
    id: "laundry",
    category: "facilities",
    title: {
      it: "Lavanderia",
      en: "Laundry",
    },
    body: {
      it: "Le lavanderie della residenza accettano Satispay e terminali POS. Non inventiamo prezzi o codici macchina in questo prototipo.",
      en: "Residence laundry machines accept Satispay and card terminals. Machine codes and prices are not invented in this prototype.",
    },
    verified: true,
    keywords: ["lavanderia", "laundry", "satispay", "washing"],
    visual: { type: "icon", icon: "laundry" },
  },
  {
    id: "wayfinding",
    category: "access",
    title: { it: "Muoversi in residenza", en: "Getting around the residence" },
    body: {
      it: "La segnaletica interna indica i servizi. I corridoi collegano gli appartamenti. L'accesso resta con badge elettronico e chiave fisica.",
      en: "Interior signs point to the facilities. Corridors connect the apartments. Access still uses an electronic badge and a physical key.",
    },
    verified: true,
    keywords: ["corridoio", "segnaletica", "wayfinding", "orientamento", "ingresso"],
    visual: { type: "photos", mediaIds: ["wayfinding", "corridor"] },
  },
  {
    id: "access",
    category: "access",
    title: {
      it: "Accesso all'edificio",
      en: "Building access",
    },
    body: {
      it: "Accesso con badge elettronico e chiave fisica. In caso di smarrimento contatta la segreteria. Lo sblocco remoto delle porte non è disponibile.",
      en: "Access uses an electronic badge and a physical key. If lost, contact the secretariat. Remote door unlocking is not available.",
    },
    verified: true,
    keywords: ["badge", "chiavi", "access", "ingresso", "keys"],
  },
  {
    id: "cleaning",
    category: "facilities",
    title: {
      it: "Pulizie",
      en: "Cleaning",
    },
    body: {
      it: "Esistono servizi di pulizia gestiti dalla residenza. Il calendario dettagliato per appartamento è contenuto dimostrativo non verificato.",
      en: "Cleaning services are operated by the residence. Detailed per-apartment schedules shown here are demonstration content and unverified.",
    },
    verified: false,
    keywords: ["pulizie", "cleaning", "pulizia"],
  },
  {
    id: "rules",
    category: "rules",
    title: {
      it: "Regole di casa",
      en: "House rules",
    },
    body: {
      it: "Rispetta gli orari di quiete, gli spazi comuni e gli altri residenti. Il regolamento completo è disponibile nei Documenti.",
      en: "Respect quiet hours, shared spaces and other residents. The full rules document is available under Documents.",
    },
    verified: true,
    keywords: ["regole", "rules", "regolamento", "quiete"],
  },
  {
    id: "wifi",
    category: "facilities",
    title: {
      it: "Wi-Fi",
      en: "Wi-Fi",
    },
    body: {
      it: "La rete Wi-Fi è disponibile in residenza. Password e nomi rete reali non sono mostrati in questo prototipo — chiedi in segreteria o apri una richiesta.",
      en: "Wi-Fi is available in the residence. Real network names and passwords are not shown in this prototype — ask the secretariat or open a request.",
    },
    verified: true,
    keywords: ["wifi", "wi-fi", "internet", "rete"],
  },
  {
    id: "payments",
    category: "admin",
    title: {
      it: "Pagamenti affitto",
      en: "Rent payments",
    },
    body: {
      it: "L'affitto si paga con bonifico bancario. Puoi caricare una prova di pagamento dal portale; la verifica è a cura della gestione.",
      en: "Rent is paid by bank transfer. You can upload proof of payment in the portal; verification is handled by management.",
    },
    verified: true,
    keywords: ["affitto", "rent", "bonifico", "pagamento", "payment"],
  },
  {
    id: "facilities",
    category: "facilities",
    title: {
      it: "Servizi della residenza",
      en: "Residence facilities",
    },
    body: {
      it: "Appartamenti con cucina e bagno condivisi, spazi comuni, lavanderia e reception in orario di segreteria. Elenco arredi specifici: contenuto demo.",
      en: "Apartments with shared kitchen and bathroom, common areas, laundry and reception during secretariat hours. Specific furniture lists are demo content.",
    },
    verified: false,
    keywords: ["servizi", "facilities", "cucina", "bagno"],
  },
  {
    id: "contact",
    category: "contacts",
    title: {
      it: "Contatti",
      en: "Contact details",
    },
    body: {
      it: "Via Walter Suzzi 2, 48124 Ravenna · Ravimm S.p.A. · viamarconi@ravimm.it · +39 393 4770225 · lun–ven 09:00–14:00.",
      en: "Via Walter Suzzi 2, 48124 Ravenna · Ravimm S.p.A. · viamarconi@ravimm.it · +39 393 4770225 · Mon–Fri 09:00–14:00.",
    },
    verified: true,
    keywords: ["contatti", "contact", "email", "indirizzo", "address"],
  },
];

export function searchGuide(query: string, locale: Locale) {
  const q = query.trim().toLowerCase();
  if (!q) return RESIDENCE_GUIDE;
  return RESIDENCE_GUIDE.filter((item) => {
    const hay = [
      item.title[locale],
      item.body[locale],
      item.category,
      ...item.keywords,
    ]
      .join(" ")
      .toLowerCase();
    return hay.includes(q);
  });
}
