import type { Locale } from "@/lib/types";

/**
 * Record content (seed data and strings written by store actions) is stored
 * as plain text, so it has no language of its own. This table pairs each known
 * Italian string with its English counterpart. `localizeContent` swaps a known
 * string to the requested locale; anything else (text typed by users, names,
 * dates) is returned unchanged.
 *
 * When a string appears twice on one side, the first pair listed wins for the
 * lookup in that direction.
 */
const PAIRS: ReadonlyArray<readonly [it: string, en: string]> = [
  // Actors
  ["Sistema", "System"],
  ["Residente", "Resident"],

  // Application history and activity log
  ["Richiesta ricevuta", "Inquiry received"],
  ["Passata alla verifica disponibilità", "Moved to availability review"],
  ["Disponibilità verificata", "Availability reviewed"],
  ["Offerta inviata", "Offer sent"],
  ["Offerta accettata", "Offer accepted"],
  ["Documenti richiesti", "Documents requested"],
  ["Deposito verificato — contratto pronto", "Deposit verified — contract ready"],
  ["Risposto a Elena Rossi", "Replied to Elena Rossi"],
  ["Sostituzione badge", "Badge replacement"],
  ["Offerta di alloggio inviata", "Sent accommodation offer"],
  ["Nuova candidatura", "New application"],
  ["Richiesta di manutenzione aperta", "Opened maintenance request"],
  ["Pagamento segnato in ritardo", "Payment marked overdue"],
  ["Candidatura creata", "Created application"],
  ["Offerta di alloggio accettata", "Accepted accommodation offer"],
  ["Offerta di alloggio rifiutata", "Declined accommodation offer"],
  ["Documento caricato", "Uploaded document"],
  ["Contratto confermato dal candidato", "Acknowledged contract"],
  ["Promemoria documenti inviato", "Sent document reminder"],
  ["Documenti del candidato approvati", "Approved applicant documents"],
  ["Messaggio inviato dal portale candidato", "Sent applicant portal message"],
  ["Check-in completato", "Completed check-in"],
  ["Risoluzione manutenzione confermata", "Confirmed maintenance resolution"],
  ["Prova di pagamento inviata", "Submitted payment proof"],
  ["Messaggio inviato dal portale", "Sent portal message"],
  ["Estensione richiesta", "Requested extension"],
  ["Partenza proposta", "Proposed departure"],
  ["Avviso pubblicato", "Published announcement"],
  ["Avviso in bozza", "Drafted announcement"],
  ["Candidatura dal sito web", "Simulated website application"],
  ["Richiesta del residente", "Simulated resident inquiry"],
  ["Prenotazione annullata", "Cancelled reservation"],
  ["Posto bloccato per manutenzione", "Blocked bed for maintenance"],
  ["Manutenzione posto conclusa", "Cleared bed maintenance"],
  ["Risposta AI approvata", "Approved AI reply"],
  ["Risposta inviata", "Sent reply"],

  // Applications
  ["Preferenza piano alto", "Preference for a high floor"],
  [
    "Candidato del ciclo completo — richiesta WordPress → offerta → check-in",
    "Demo lifecycle applicant — WordPress inquiry → offer → check-in",
  ],

  // Documents
  ["Contratto di locazione", "Lease agreement"],
  ["Verbale di consegna", "Handover record"],
  ["Quietanza affitto novembre", "November rent receipt"],
  ["Offerta alloggio", "Accommodation offer"],
  ["Scansione passaporto", "Passport scan"],
  ["Certificato di iscrizione", "Enrollment certificate"],
  ["Passaporto o documento d'identità", "Passport or identity document"],
  ["Regolamento di residenza", "Residence rules"],
  ["Informazioni check-in", "Check-in information"],
  ["Immagine illeggibile — richiedere nuovo invio", "Image unreadable — request resubmission"],
  [
    "Contratto tra Ravimm S.p.A. e Elena Rossi per il posto letto A01-1 a Via Marconi — A Student Place. Periodo: 01/09/2026 – 30/06/2027. Canone mensile: €450. Deposito cauzionale: €450.",
    "Contract between Ravimm S.p.A. and Elena Rossi for bed A01-1 at Via Marconi — A Student Place. Period: 01/09/2026 – 30/06/2027. Monthly rent: €450. Security deposit: €450.",
  ],
  [
    "Verbale di consegna alloggio A01-1. Chiavi e badge consegnati. Stato arredi: conforme. Firma residente e staff.",
    "Handover record for accommodation A01-1. Keys and badge handed over. Furniture condition: compliant. Signed by resident and staff.",
  ],
  [
    "Quietanza: affitto novembre 2026 — €450 — riferimento RENT-NOV-RES01. Verificato da Marianna.",
    "Receipt: November 2026 rent — €450 — reference RENT-NOV-RES01. Verified by Marianna.",
  ],
  [
    "Scansione del documento d'identità di Jonas Keller — nuovo invio richiesto.",
    "Identity document scan for Jonas Keller — resubmission requested.",
  ],
  [
    "Regolamento Via Marconi: rispetto degli orari di quiete, uso corretto degli spazi comuni, lavanderia con Satispay/POS, badge obbligatorio per gli accessi.",
    "Via Marconi rules: respect quiet hours, use shared spaces properly, laundry with Satispay/POS, badge required for access.",
  ],
  [
    "Check-in in segreteria (lun–ven 09:00–14:00). Porta documento d'identità. Badge e chiave fisica vengono consegnati al primo accesso.",
    "Check-in at the secretariat (Mon–Fri 09:00–14:00). Bring an ID document. Badge and physical key are handed over on first access.",
  ],

  // Check-in checklist
  ["Contratto verificato", "Contract reviewed"],
  ["Deposito verificato", "Deposit verified"],
  ["Deposito verificato", "Verified deposit"],
  ["Camera preparata", "Room prepared"],
  ["Verbale di consegna preparato", "Handover report prepared"],
  ["Badge di accesso emesso", "Access badge issued"],
  ["Chiave fisica consegnata", "Physical key handed over"],
  ["Arrivo del residente confermato", "Resident arrival confirmed"],

  // Required documents
  ["Scansione documento d'identità", "ID scan"],
  ["Prova di disponibilità economica", "Proof of funds"],
  ["Passaporto", "Passport"],
  ["Codice fiscale italiano", "Italian tax code (codice fiscale)"],
  ["Iscrizione universitaria", "University enrollment"],
  ["Documentazione del garante", "Guarantor documentation"],
  ["Certificato di iscrizione", "Enrollment certificate"],

  // Payments
  ["Bonifico", "Bank transfer"],

  // Conversations
  ["Disponibilità stanza singola febbraio", "Single room availability in February"],
  ["Conferma offerta alloggio", "Accommodation offer confirmation"],
  ["Perdita badge accesso", "Lost access badge"],
  ["Richiesta quietanza novembre", "November receipt request"],
  ["DM Instagram — disponibilità marzo", "Instagram DM — March availability"],
  ["Offerta alloggio — posto singola A07-1", "Accommodation offer — single room A07-1"],
  [
    "Buongiorno, vorrei sapere se c'è disponibilità per una singola da febbraio.",
    "Good morning, I would like to know if a single room is available from February.",
  ],
  [
    "Ciao Sofia, stiamo valutando le disponibilità. Ti aggiorniamo entro venerdì.",
    "Hi Sofia, we are checking availability. We will update you by Friday.",
  ],
  [
    "Ho smarrito il badge. Posso passare in segreteria domani mattina?",
    "I lost my badge. Can I come by the secretariat tomorrow morning?",
  ],
  [
    "Certo, siamo aperti fino alle 14:00. Porta un documento d'identità.",
    "Of course, we are open until 14:00. Please bring an ID document.",
  ],
  [
    "Ti abbiamo inviato l'offerta per il posto letto A12-1. Confermi entro 5 giorni?",
    "We sent you the offer for bed A12-1. Can you confirm within 5 days?",
  ],
  [
    "Ciao! Ho visto Via Marconi su Instagram — ci sono camere singole per metà gennaio?",
    "Hi! Saw Via Marconi on Instagram — any single rooms for mid-January?",
  ],
  [
    "Interno: verificare la disponibilità di A09 / A10 prima di proporre.",
    "Internal: check A09 / A10 availability before proposing.",
  ],
  [
    "Ciao Jonas, ti abbiamo inviato un'offerta per una camera singola (A07-1). Puoi accettarla o rifiutarla dal portale candidati entro 5 giorni.",
    "Hi Jonas, we sent you an offer for a single room (A07-1). You can accept or decline it from the applicant portal within 5 days.",
  ],
  [
    "Grazie — oggi rivedrò i dettagli dell'offerta nel portale.",
    "Thank you — I will review the offer details in the portal today.",
  ],
  ["Nuova risposta", "New reply"],
  ["Offerta rifiutata", "Offer declined"],
  ["Documento da revisionare", "Document to review"],
  ["Contratto confermato", "Contract confirmed"],
  ["Contratto confermato", "Contract acknowledged"],
  ["Contratto confermato", "Confirmed demo contract"],
  ["Istruzioni di arrivo", "Arrival instructions"],
  ["Documenti approvati", "Documents approved"],
  ["Messaggio candidato", "Applicant message"],
  ["Contratto pronto", "Contract ready"],
  ["Nuova manutenzione", "New maintenance"],
  ["Messaggio residente", "Resident message"],
  ["Nuova email", "New email"],

  // Maintenance
  ["Rubinetto che perde", "Leaking tap"],
  ["Perdita continua nel lavandino del bagno.", "Constant leak from the bathroom sink."],
  ["Lampada corridoio", "Hallway lamp"],
  [
    "Illuminazione non funzionante nel corridoio dell'appartamento.",
    "Lighting not working in the apartment hallway.",
  ],
  ["Problema scarico lavatrice", "Washing machine drain problem"],
  [
    "Acqua che non scarica correttamente nella zona lavanderia condivisa.",
    "Water not draining properly in the shared laundry area.",
  ],
  ["Tapparella bloccata", "Stuck roller shutter"],
  ["La tapparella della camera non sale completamente.", "The room's roller shutter does not go all the way up."],
  ["Wi-Fi instabile in camera", "Unstable Wi-Fi in the room"],
  ["Connessione che si interrompe spesso la sera.", "Connection drops often in the evening."],
  ["Manutenzione esterna", "External maintenance"],
  ["Lun–Mer mattina", "Mon–Wed morning"],
  ["Dopo le 18:00", "After 18:00"],
  ["Tecnico in arrivo entro venerdì.", "Technician arriving by Friday."],
  ["Grazie, ora funziona.", "Thanks, it works now."],
  ["Fine corso — check-out concordato", "End of course — check-out agreed"],
  ["Intervento idraulico programmato", "Scheduled plumbing work"],

  // Tasks
  ["Revisionare candidatura Sofia Martínez", "Review application Sofia Martínez"],
  ["Preparazione check-in — badge Elena Rossi", "Check-in prep — badge Elena Rossi"],
  ["Badge sostitutivo dopo segnalazione di smarrimento", "Replacement badge after loss report"],
  ["Badge vuoto preparato, in attesa della foto.", "Badge blank prepared, waiting for photo."],
  ["Sollecito pagamento Giulia Ferretti", "Payment reminder Giulia Ferretti"],
  ["Follow-up intervento A17", "A17 repair follow-up"],
  ["Preparazione check-out Giulia Ferretti", "Check-out prep Giulia Ferretti"],
  ["Pulizia A09 dopo partenza", "A09 cleaning after departure"],
  ["Rinnovo contratto Mateo Silva", "Mateo Silva contract renewal"],

  // Announcements
  ["Orari segreteria — novembre", "Secretariat hours — November"],
  [
    "La segreteria è aperta dal lunedì al venerdì, 09:00–14:00. Per urgenze scrivere via email.",
    "The secretariat is open Monday to Friday, 09:00–14:00. For urgent matters, please email.",
  ],
  ["Manutenzione lavanderia A17", "A17 laundry maintenance"],
  [
    "L'appartamento A17 è temporaneamente in manutenzione idraulica. Grazie per la pazienza.",
    "Apartment A17 is temporarily under plumbing maintenance. Thank you for your patience.",
  ],
  ["Pagamenti affitto dicembre", "December rent payments"],
  [
    "Ricordiamo di effettuare il bonifico entro il giorno 5 di ogni mese indicando il riferimento contratto.",
    "Please remember to make the bank transfer by the 5th of each month, quoting the contract reference.",
  ],

  // Notifications
  ["Yuki Tanaka ha inviato una richiesta di alloggio.", "Yuki Tanaka submitted an accommodation request."],
  ["Pagamento in ritardo", "Overdue payment"],
  ["Giulia Ferretti — affitto novembre non saldato.", "Giulia Ferretti — November rent unpaid."],
  ["Avviso lavanderia", "Laundry notice"],
  ["Manutenzione programmata sull'appartamento A17.", "Scheduled maintenance on apartment A17."],
  ["Offerta disponibile", "Offer available"],
  [
    "Jonas Keller — offerta per camera singola A07-1 pronta da rivedere.",
    "Jonas Keller — offer for single room A07-1 ready to review.",
  ],
  [
    "Scansione passaporto — Yuki Tanaka in coda di revisione.",
    "Passport scan — Yuki Tanaka in review queue.",
  ],
];

const IT_TO_EN = new Map<string, string>();
const EN_TO_IT = new Map<string, string>();
for (const [it, en] of PAIRS) {
  if (!IT_TO_EN.has(it)) IT_TO_EN.set(it, en);
  if (!EN_TO_IT.has(en)) EN_TO_IT.set(en, it);
}

/** Patterns for generated labels that embed an identifier. */
const PATTERNS: ReadonlyArray<readonly [it: RegExp, en: RegExp, toIt: string, toEn: string]> = [
  [/^Appartamento (\w+)$/, /^Apartment (\w+)$/, "Appartamento $1", "Apartment $1"],
];

export function localizeContent(locale: Locale, text: string): string {
  const table = locale === "it" ? EN_TO_IT : IT_TO_EN;
  const known = table.get(text);
  if (known !== undefined) return known;
  for (const [itRe, enRe, toIt, toEn] of PATTERNS) {
    const re = locale === "it" ? enRe : itRe;
    if (re.test(text)) return text.replace(re, locale === "it" ? toIt : toEn);
  }
  return text;
}

/**
 * Returns a copy of the record collections with every known string translated
 * to `locale`. Unchanged objects keep their reference so selectors stay stable.
 */
export function localizeValue<T>(locale: Locale, value: T): T {
  if (typeof value === "string") return localizeContent(locale, value) as T;
  if (Array.isArray(value)) {
    let changed = false;
    const next = value.map((item) => {
      const out = localizeValue(locale, item);
      if (out !== item) changed = true;
      return out;
    });
    return (changed ? next : value) as T;
  }
  if (value && typeof value === "object") {
    let changed = false;
    const next: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      const out = localizeValue(locale, v);
      if (out !== v) changed = true;
      next[k] = out;
    }
    return (changed ? next : value) as T;
  }
  return value;
}
