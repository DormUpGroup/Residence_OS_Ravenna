import type { PropertyMediaId } from "@/lib/property-media";
import type { Locale } from "@/lib/types";

export type AssistantIntent =
  | "wifi"
  | "laundry"
  | "satispay"
  | "secretariat"
  | "access"
  | "study"
  | "coffee"
  | "navigation"
  | "rent"
  | "maintenance"
  | "heating"
  | "checkout"
  | "renewal"
  | "staff"
  | "greeting"
  | "unknown";

export type AssistantReply = {
  intent: AssistantIntent;
  text: string;
  suggestMaintenance?: boolean;
  maintenanceCategory?: "heating_ac" | "other";
  maintenanceTitle?: { it: string; en: string };
  maintenanceDescription?: { it: string; en: string };
  offerStaffContact?: boolean;
  mediaIds?: PropertyMediaId[];
};

const INTENT_PATTERNS: Array<{ intent: AssistantIntent; patterns: RegExp[] }> = [
  {
    intent: "heating",
    patterns: [
      /riscald/i,
      /heating/i,
      /calorifer/i,
      /termosifon/i,
      /condizionator/i,
      /\bac\b/i,
      /freddo in camera/i,
      /too cold/i,
      /too hot/i,
    ],
  },
  {
    intent: "wifi",
    patterns: [/wi[\s-]?fi/i, /internet/i, /rete/i, /password/i, /router/i],
  },
  {
    intent: "laundry",
    patterns: [/lavander/i, /laundry/i, /washing/i, /asciugatr/i, /dryer/i],
  },
  {
    intent: "satispay",
    patterns: [/satispay/i],
  },
  {
    intent: "secretariat",
    patterns: [/segret/i, /orari/i, /opening hours/i, /reception/i, /ricevimento/i],
  },
  {
    intent: "access",
    patterns: [/badge/i, /chiav/i, /access/i, /ingresso/i, /door/i, /porta/i],
  },
  {
    intent: "study",
    patterns: [/aula studio/i, /study room/i, /sala studio/i, /emeroteca/i],
  },
  {
    intent: "coffee",
    patterns: [/caffetteria/i, /caff[eè]/i, /coffee/i, /area pausa/i],
  },
  {
    intent: "navigation",
    patterns: [/segnaletica/i, /wayfinding/i, /orient/i, /corridoio/i, /social plaza/i, /piazza sociale/i],
  },
  {
    intent: "rent",
    patterns: [/affitto/i, /rent/i, /bonifico/i, /pagamento/i, /payment/i, /iban/i],
  },
  {
    intent: "checkout",
    patterns: [/check[\s-]?out/i, /partenza/i, /departure/i, /lasciare/i],
  },
  {
    intent: "renewal",
    patterns: [/rinnov/i, /renew/i, /estension/i, /extension/i, /prolung/i],
  },
  {
    intent: "maintenance",
    patterns: [
      /manutenz/i,
      /maintenance/i,
      /guasto/i,
      /rotto/i,
      /broken/i,
      /problema/i,
      /issue/i,
      /riparaz/i,
    ],
  },
  {
    intent: "staff",
    patterns: [/contatt/i, /parlare/i, /staff/i, /human/i, /persona/i, /operatore/i],
  },
  {
    intent: "greeting",
    patterns: [/^(ciao|hi|hello|buongiorno|buonasera|hey)\b/i],
  },
];

export function detectIntent(message: string): AssistantIntent {
  for (const entry of INTENT_PATTERNS) {
    if (entry.patterns.some((p) => p.test(message))) return entry.intent;
  }
  return "unknown";
}

export function replyForIntent(
  intent: AssistantIntent,
  locale: Locale,
  originalMessage?: string,
): AssistantReply {
  const heatingFromText =
    intent === "heating" ||
    (intent === "maintenance" &&
      originalMessage &&
      /riscald|heating|calorifer|condizion/i.test(originalMessage));

  if (heatingFromText) {
    return {
      intent: "heating",
      suggestMaintenance: true,
      maintenanceCategory: "heating_ac",
      maintenanceTitle: {
        it: "Problema riscaldamento / climatizzazione",
        en: "Heating / air conditioning issue",
      },
      maintenanceDescription: {
        it:
          originalMessage?.trim() ||
          "Problema al riscaldamento o climatizzazione segnalato dall'assistente.",
        en:
          originalMessage?.trim() ||
          "Heating or air conditioning issue reported via the assistant.",
      },
      text:
        locale === "it"
          ? "Sembra un problema di riscaldamento o climatizzazione. Posso creare una richiesta di manutenzione collegata al tuo appartamento e alla tua camera. Confermi?"
          : "This sounds like a heating or air-conditioning issue. I can create a maintenance request linked to your apartment and room. Shall I proceed?",
    };
  }

  const replies: Record<AssistantIntent, AssistantReply> = {
    wifi: {
      intent: "wifi",
      text:
        locale === "it"
          ? "Il Wi-Fi è disponibile in residenza. Password e nomi rete reali non sono mostrati in questo prototipo dimostrativo. Per assistenza apri una richiesta Internet o contatta la segreteria."
          : "Wi-Fi is available in the residence. Real network names and passwords are not shown in this demonstration prototype. Open an Internet request or contact the secretariat for help.",
      offerStaffContact: true,
    },
    laundry: {
      intent: "laundry",
      text:
        locale === "it"
          ? "La lavanderia accetta Satispay e terminali POS. Codici macchina e tariffe dettagliate non sono inventati qui: chiedi in segreteria se ti serve supporto operativo."
          : "Laundry accepts Satispay and card terminals. Machine codes and detailed tariffs are not invented here — ask the secretariat for operational help.",
    },
    satispay: {
      intent: "satispay",
      text:
        locale === "it"
          ? "Satispay è usato per i pagamenti lavanderia (e POS). L'affitto invece si paga tipicamente con bonifico; puoi caricare la prova di pagamento nel portale."
          : "Satispay is used for laundry payments (plus card terminals). Rent is typically paid by bank transfer; you can upload proof of payment in the portal.",
    },
    secretariat: {
      intent: "secretariat",
      text:
        locale === "it"
          ? "Segreteria Via Marconi: lunedì–venerdì, 09:00–14:00. Per urgenze fuori orario usa Messaggi nel portale."
          : "Via Marconi secretariat: Monday–Friday, 09:00–14:00. Outside hours, use Messages in the portal.",
    },
    access: {
      intent: "access",
      text:
        locale === "it"
          ? "Accesso con badge elettronico e chiave fisica. Non è previsto lo sblocco remoto delle porte. Se hai perso il badge, apri una richiesta «Badge e chiavi» o scrivi in segreteria."
          : "Access uses an electronic badge and physical key. Remote door unlocking is not available. If you lost your badge, open an Access badge request or message the secretariat.",
    },
    study: {
      intent: "study",
      mediaIds: ["study-room"],
      text:
        locale === "it"
          ? "L'aula studio è uno spazio comune della residenza, con tavoli. In questo prototipo non ci sono orari di prenotazione."
          : "The study room is a shared space in the residence, with tables. This prototype does not include booking hours.",
    },
    coffee: {
      intent: "coffee",
      mediaIds: ["coffee-area"],
      text:
        locale === "it"
          ? "L'area caffè e pausa è negli spazi comuni. Non sono indicati listini o orari di servizio aggiuntivi."
          : "The coffee and break area is in the common spaces. Menus and extra service hours are not listed here.",
    },
    navigation: {
      intent: "navigation",
      mediaIds: /social|piazza/i.test(originalMessage ?? "")
        ? ["social-plaza"]
        : ["wayfinding", "corridor"],
      text:
        locale === "it"
          ? "Per orientarti usa la segnaletica e i corridoi. L'accesso resta con badge elettronico e chiave fisica."
          : "Use the signs and corridors to find your way. Access still uses an electronic badge and a physical key.",
    },
    rent: {
      intent: "rent",
      text:
        locale === "it"
          ? "L'affitto si paga con bonifico. Nella sezione Pagamenti trovi scadenze, storico e istruzioni dimostrative IBAN. La verifica della prova di pagamento è fatta dalla gestione."
          : "Rent is paid by bank transfer. In Payments you will find due dates, history and fictional IBAN instructions. Proof-of-payment verification is handled by management.",
    },
    maintenance: {
      intent: "maintenance",
      text:
        locale === "it"
          ? "Posso aiutarti ad aprire una richiesta di manutenzione. Descrivi il problema oppure vai su Richieste → Segnala un problema."
          : "I can help you open a maintenance request. Describe the issue, or go to Requests → Report a problem.",
      suggestMaintenance: true,
      maintenanceCategory: "other",
      maintenanceTitle: {
        it: "Richiesta di manutenzione",
        en: "Maintenance request",
      },
      maintenanceDescription: {
        it: originalMessage?.trim() || "Problema segnalato tramite assistente.",
        en: originalMessage?.trim() || "Issue reported via the assistant.",
      },
    },
    heating: {
      intent: "heating",
      text: "",
    },
    checkout: {
      intent: "checkout",
      text:
        locale === "it"
          ? "Per il check-out puoi proporre una data di partenza in Rinnovo e partenza. Le istruzioni operative (restituzione badge/chiavi, verbale) sono nella guida e non chiudono automaticamente il contratto legale."
          : "For check-out, propose a departure date under Renewal & departure. Operational instructions (badge/key return, handover) are in the guide and do not automatically finalize legal contract changes.",
    },
    renewal: {
      intent: "renewal",
      text:
        locale === "it"
          ? "Puoi richiedere un'estensione del soggiorno da Rinnovo e partenza. La richiesta appare nel workspace gestione; l'approvazione aggiorna i record condivisi senza finalizzare atti legali."
          : "You can request a stay extension under Renewal & departure. The request appears in the management workspace; approval updates shared records without finalizing legal contracts.",
    },
    staff: {
      intent: "staff",
      offerStaffContact: true,
      text:
        locale === "it"
          ? "Certamente. Posso aprire un messaggio per la segreteria dalla sezione Messaggi, oppure puoi scrivere direttamente lì."
          : "Of course. I can help you contact staff from Messages, or you can write there directly.",
    },
    greeting: {
      intent: "greeting",
      text:
        locale === "it"
          ? "Ciao! Sono l'assistente dimostrativo di Via Marconi. Posso aiutarti su Wi-Fi, lavanderia, pagamenti, accessi, manutenzione e rinnovi — senza inventare password o codici reali."
          : "Hi! I'm the Via Marconi demonstration assistant. I can help with Wi-Fi, laundry, payments, access, maintenance and renewals — without inventing real passwords or codes.",
    },
    unknown: {
      intent: "unknown",
      offerStaffContact: true,
      text:
        locale === "it"
          ? "Non ho una risposta verificata per questa domanda nel prototipo. Posso metterti in contatto con lo staff dalla sezione Messaggi."
          : "I don't have a verified answer for that in this prototype. I can connect you with staff from the Messages section.",
    },
  };

  return replies[intent];
}

export type ChatMessage = {
  id: string;
  role: "user" | "assistant" | "system";
  body: string;
  createdAt: string;
  suggestMaintenance?: boolean;
  offerStaffContact?: boolean;
  mediaIds?: PropertyMediaId[];
};
