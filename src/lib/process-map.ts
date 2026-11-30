import type { Locale } from "@/lib/types";

export type L = { it: string; en: string };
export type Actor = "applicant" | "resident" | "management" | "service";
/** confirmed = stated in project docs; assumed = typical for the sector, verify with the operator. */
export type Certainty = "confirmed" | "assumed";

export interface ProcessNode {
  id: string;
  icon: string;
  title: L;
  summary: L;
  /** How it works today at Via Marconi. */
  today: L;
  /** What Residence OS does in the prototype. */
  system: L;
  actors: Actor[];
  certainty: Certainty;
  tools?: string[];
  /** Prototype route that demonstrates this step. */
  route?: string;
  /** Other node ids this step feeds or depends on. */
  links?: string[];
  children?: ProcessNode[];
}

export const actorLabels: Record<Actor, L> = {
  applicant: { it: "Candidato", en: "Applicant" },
  resident: { it: "Residente", en: "Resident" },
  management: { it: "Gestione (Alberto, Marianna, segreteria)", en: "Management (Alberto, Marianna, secretariat)" },
  service: { it: "Servizi (pulizie, manutenzione)", en: "Services (cleaning, maintenance)" },
};

export const actorShort: Record<Actor, L> = {
  applicant: { it: "Candidato", en: "Applicant" },
  resident: { it: "Residente", en: "Resident" },
  management: { it: "Gestione", en: "Management" },
  service: { it: "Servizi", en: "Services" },
};

export function t(l: L, locale: Locale): string {
  return l[locale];
}

export const processTree: ProcessNode = {
  id: "root",
  icon: "Building2",
  title: {
    it: "Via Marconi — ciclo di vita dello studente",
    en: "Via Marconi — student lifecycle",
  },
  summary: {
    it: "Ravimm S.p.A. gestisce a Ravenna 18 appartamenti, 36 camere e 44 posti letto per studenti internazionali e giovani professionisti. Ogni persona attraversa sei fasi, dalla prima richiesta all'uscita; il posto liberato rientra nella disponibilità.",
    en: "Ravimm S.p.A. runs 18 apartments, 36 rooms and 44 beds in Ravenna for international students and young professionals. Everyone moves through six stages, from first inquiry to move-out; the freed bed goes back into availability.",
  },
  today: {
    it: "Comunicazione via email e Instagram, sito WordPress multilingua con form online, segreteria lun–ven 09:00–14:00, bonifici per affitto e deposito.",
    en: "Email and Instagram communication, multilingual WordPress site with an online form, secretariat Mon–Fri 09:00–14:00, bank transfers for rent and deposit.",
  },
  system: {
    it: "Un'unica base dati condivisa tra Workspace gestione, Portale candidati e Portale residenti.",
    en: "One shared dataset across the Management Workspace, Applicant Portal and Resident Portal.",
  },
  actors: ["applicant", "resident", "management", "service"],
  certainty: "confirmed",
  route: "/manage",
  children: [
    {
      id: "acquire",
      icon: "Megaphone",
      title: { it: "1. Acquisizione", en: "1. Acquisition" },
      summary: {
        it: "Come le persone scoprono la residenza e arrivano al primo contatto.",
        en: "How people discover the residence and make first contact.",
      },
      today: {
        it: "Sito pubblico WordPress multilingua e Instagram portano a un form online o a un'email.",
        en: "The public multilingual WordPress site and Instagram lead to an online form or an email.",
      },
      system: {
        it: "Fuori dal prototipo: il sito resta com'è. Il prototipo parte dal momento in cui arriva la richiesta.",
        en: "Outside the prototype: the site stays as is. The prototype starts when the inquiry arrives.",
      },
      actors: ["applicant", "management"],
      certainty: "confirmed",
      children: [
        {
          id: "site",
          icon: "Globe",
          title: { it: "Sito WordPress multilingua", en: "Multilingual WordPress site" },
          summary: {
            it: "Vetrina pubblica con form di candidatura online.",
            en: "Public showcase with an online application form.",
          },
          today: {
            it: "Il sito esiste già in più lingue; la candidatura passa da un form online.",
            en: "The site already exists in several languages; applications go through an online form.",
          },
          system: {
            it: "Il pulsante «Simula richiesta dal sito» inserisce una candidatura WordPress (Lea Hoffmann). Nessuna integrazione reale.",
            en: "The “Simulate website application” button inserts a WordPress application (Lea Hoffmann). No real integration.",
          },
          actors: ["applicant"],
          certainty: "confirmed",
          tools: ["WordPress"],
          route: "/manage/integrations",
          links: ["form"],
        },
        {
          id: "instagram",
          icon: "Camera",
          title: { it: "Instagram", en: "Instagram" },
          summary: {
            it: "Canale social usato anche per le conversazioni.",
            en: "Social channel also used for conversations.",
          },
          today: {
            it: "Instagram è un canale di comunicazione attivo con i potenziali candidati.",
            en: "Instagram is an active communication channel with prospective applicants.",
          },
          system: {
            it: "Non simulato: il canale appare come origine possibile nell'Inbox, senza collegamento reale.",
            en: "Not simulated: the channel appears as a possible origin in the Inbox, with no real connection.",
          },
          actors: ["applicant", "management"],
          certainty: "confirmed",
          tools: ["Instagram"],
          route: "/manage/inbox",
        },
        {
          id: "partners",
          icon: "GraduationCap",
          title: { it: "Università e programmi Erasmus", en: "Universities and Erasmus programmes" },
          summary: {
            it: "Fonte tipica di studenti internazionali con date fisse di semestre.",
            en: "Typical source of international students with fixed semester dates.",
          },
          today: {
            it: "Da verificare con Ravimm quali accordi o partner esistono.",
            en: "To verify with Ravimm which agreements or partners exist.",
          },
          system: {
            it: "Il caso demo di Lea (febbraio–giugno, Erasmus) mostra come le date vengono estratte dal messaggio.",
            en: "Lea's demo case (February–June, Erasmus) shows how dates are extracted from the message.",
          },
          actors: ["applicant", "management"],
          certainty: "assumed",
        },
      ],
    },
    {
      id: "intake",
      icon: "Inbox",
      title: { it: "2. Richiesta e candidatura", en: "2. Inquiry and application" },
      summary: {
        it: "Ogni richiesta, da qualunque canale, diventa un unico record candidato.",
        en: "Every inquiry, from any channel, becomes a single applicant record.",
      },
      today: {
        it: "La segreteria legge email, form e messaggi in luoghi diversi, risponde e controlla le disponibilità a mano. Orario: lun–ven 09:00–14:00.",
        en: "The secretariat reads email, forms and messages in separate places, replies and checks availability by hand. Hours: Mon–Fri 09:00–14:00.",
      },
      system: {
        it: "Inbox unificata, estrazione dati, disponibilità per date e bozza di risposta (simulata, senza AI reale).",
        en: "Unified Inbox, data extraction, availability by dates and a reply draft (simulated, no real AI).",
      },
      actors: ["applicant", "management"],
      certainty: "confirmed",
      route: "/manage/inbox",
      children: [
        {
          id: "form",
          icon: "FileInput",
          title: { it: "Form di candidatura online", en: "Online application form" },
          summary: { it: "Canale strutturato: lingua, date, tipo di camera.", en: "Structured channel: language, dates, room type." },
          today: {
            it: "Il form del sito WordPress raccoglie la candidatura.",
            en: "The WordPress site form collects the application.",
          },
          system: {
            it: "Crea un'applicazione in stato «nuova richiesta» e una conversazione nell'Inbox.",
            en: "Creates an application in “new inquiry” status and an Inbox conversation.",
          },
          actors: ["applicant"],
          certainty: "confirmed",
          tools: ["WordPress"],
          route: "/manage/applications",
          links: ["triage"],
        },
        {
          id: "email",
          icon: "Mail",
          title: { it: "Email diretta", en: "Direct email" },
          summary: { it: "Testo libero, spesso in lingue diverse.", en: "Free text, often in different languages." },
          today: {
            it: "La comunicazione avviene soprattutto via email.",
            en: "Communication happens mostly by email.",
          },
          system: {
            it: "«Simula email in arrivo» (Noah Berg) crea o riutilizza la persona senza duplicati.",
            en: "“Simulate incoming email” (Noah Berg) creates or reuses the person with no duplicates.",
          },
          actors: ["applicant", "management"],
          certainty: "confirmed",
          tools: ["Email"],
          route: "/manage/inbox",
          links: ["triage"],
        },
        {
          id: "triage",
          icon: "ScanSearch",
          title: { it: "Triage ed estrazione dati", en: "Triage and data extraction" },
          summary: {
            it: "Capire chi scrive, quando e che camera vuole.",
            en: "Work out who is writing, when and which room they want.",
          },
          today: {
            it: "Lettura manuale del messaggio e annotazione dei dati.",
            en: "Manual reading of the message and note-taking.",
          },
          system: {
            it: "«Estrai dati» riconosce lingua, profilo, tipo di camera, città e date; ogni nuova richiesta crea in automatico una attività con urgenza calcolata.",
            en: "“Extract data” detects language, profile, room type, city and dates; every new inquiry also creates a task with an automatically computed urgency.",
          },
          actors: ["management"],
          certainty: "confirmed",
          route: "/manage/inbox",
          links: ["availability"],
        },
        {
          id: "availability",
          icon: "CalendarSearch",
          title: { it: "Verifica disponibilità per date", en: "Availability check by dates" },
          summary: {
            it: "Quali dei 44 posti sono liberi nel periodo richiesto.",
            en: "Which of the 44 beds are free in the requested period.",
          },
          today: {
            it: "Il controllo dipende dall'organizzazione interna dei dati di occupazione.",
            en: "The check depends on how occupancy data is kept internally.",
          },
          system: {
            it: "Timeline Appartamento → Camera → Posto letto con ricerca disponibilità; propone solo letti liberi nelle date richieste.",
            en: "Apartment → Room → Bed timeline with availability search; it proposes only beds free for the requested dates.",
          },
          actors: ["management"],
          certainty: "confirmed",
          route: "/manage/occupancy",
          links: ["assign"],
        },
      ],
    },
    {
      id: "offer",
      icon: "Handshake",
      title: { it: "3. Offerta e prenotazione", en: "3. Offer and booking" },
      summary: {
        it: "Dal letto individuato all'accettazione del candidato.",
        en: "From the chosen bed to the applicant's acceptance.",
      },
      today: {
        it: "Offerta comunicata via email e accettazione per iscritto.",
        en: "Offer sent by email and acceptance given in writing.",
      },
      system: {
        it: "Offerta con camera, canone e foto del tipo di camera; il candidato accetta o rifiuta dal portale.",
        en: "Offer with room, rent and room-type photos; the applicant accepts or declines in the portal.",
      },
      actors: ["management", "applicant"],
      certainty: "assumed",
      route: "/manage/applications",
      children: [
        {
          id: "assign",
          icon: "BedDouble",
          title: { it: "Assegnazione posto letto", en: "Bed assignment" },
          summary: {
            it: "28 singole e 8 doppie (16 letti) = 44 posti.",
            en: "28 singles and 8 twins (16 beds) = 44 beds.",
          },
          today: {
            it: "La gestione sceglie il posto in base a date e preferenza di camera.",
            en: "Management picks a bed based on dates and room preference.",
          },
          system: {
            it: "Assegnazione dal drawer della candidatura; il letto diventa «riservato». Dopo l'offerta il posto non si cambia direttamente: la gestione propone un altro letto e il candidato deve accettare.",
            en: "Assignment from the application drawer; the bed becomes “reserved”. After the offer the bed cannot be swapped directly: management proposes another bed and the applicant must accept.",
          },
          actors: ["management"],
          certainty: "confirmed",
          route: "/manage/applications",
          links: ["send-offer"],
        },
        {
          id: "send-offer",
          icon: "Send",
          title: { it: "Invio offerta", en: "Sending the offer" },
          summary: { it: "Messaggio e record offerta condivisi.", en: "Shared message and offer record." },
          today: {
            it: "Offerta inviata tramite i canali di comunicazione esistenti.",
            en: "Offer sent through the existing communication channels.",
          },
          system: {
            it: "«Invia offerta» è disponibile solo prima dell'invio; poi la gestione può solo ricordare l'offerta al candidato. L'invio crea la prenotazione e scrive nel thread dell'Inbox.",
            en: "“Send offer” exists only before the offer goes out; afterwards management can only send an offer reminder. Sending creates the reservation and writes into the Inbox thread.",
          },
          actors: ["management"],
          certainty: "confirmed",
          route: "/manage/applications",
          links: ["accept"],
        },
        {
          id: "accept",
          icon: "BadgeCheck",
          title: { it: "Accettazione del candidato", en: "Applicant acceptance" },
          summary: { it: "Il candidato conferma o declina.", en: "The applicant confirms or declines." },
          today: {
            it: "Risposta via email.",
            en: "Reply by email.",
          },
          system: {
            it: "Il Portale candidati mostra l'offerta con galleria, canone e chi vive già nell'appartamento; accettando si sbloccano documenti e pagamenti. Rifiutando, il letto torna libero.",
            en: "The Applicant Portal shows the offer with a gallery, rent and who already lives in the apartment; accepting unlocks documents and payments. Declining frees the bed.",
          },
          actors: ["applicant"],
          certainty: "confirmed",
          route: "/applicant/offer",
          links: ["docs"],
        },
      ],
    },
    {
      id: "onboard",
      icon: "ClipboardCheck",
      title: { it: "4. Onboarding e arrivo", en: "4. Onboarding and arrival" },
      summary: {
        it: "Documenti, deposito, contratto e consegna del posto letto.",
        en: "Documents, deposit, contract and handover of the bed.",
      },
      today: {
        it: "Documenti e contratto per email; deposito e primo affitto con bonifico bancario; check-in con badge elettronico e chiavi fisiche.",
        en: "Documents and contract by email; deposit and first rent by bank transfer; check-in with electronic badge and physical keys.",
      },
      system: {
        it: "Percorso guidato in quattro passaggi con verifica della gestione a ogni passo.",
        en: "Guided four-step path with a management verification at each step.",
      },
      actors: ["applicant", "management"],
      certainty: "confirmed",
      route: "/applicant",
      children: [
        {
          id: "docs",
          icon: "FileText",
          title: { it: "Documenti", en: "Documents" },
          summary: { it: "Copia del documento d'identità e dati personali.", en: "ID copy and personal details." },
          today: {
            it: "Il candidato invia i documenti via email.",
            en: "The applicant sends documents by email.",
          },
          system: {
            it: "Il caricamento è possibile solo dopo l'accettazione. La gestione vede data e nome del file, i documenti nuovi in giallo, apre il file (PDF generato) e approva o rifiuta.",
            en: "Upload is possible only after accepting the offer. Management sees file name and upload date, new documents highlighted in yellow, opens the file (generated PDF) and approves or rejects.",
          },
          actors: ["applicant", "management"],
          certainty: "confirmed",
          route: "/applicant/documents",
          links: ["deposit"],
        },
        {
          id: "deposit",
          icon: "Landmark",
          title: { it: "Deposito via bonifico", en: "Deposit by bank transfer" },
          summary: { it: "Il pagamento è un bonifico, non un incasso online.", en: "Payment is a bank transfer, not online collection." },
          today: {
            it: "Caparra e affitto si pagano con bonifico bancario; la segreteria controlla l'estratto conto.",
            en: "Deposit and rent are paid by bank transfer; the secretariat checks the bank statement.",
          },
          system: {
            it: "«Verifica» esiste solo con una ricevuta allegata (altrimenti: promemoria o «segna ricevuto»), sempre con conferma. La ricevuta si può rifiutare con motivo; il candidato è avvisato in ogni caso.",
            en: "“Verify” exists only with an attached receipt (otherwise: reminder or “mark received”), always behind a confirmation. A receipt can be declined with a reason; the applicant is notified either way.",
          },
          actors: ["applicant", "management"],
          certainty: "confirmed",
          tools: ["Bank transfer"],
          route: "/manage/payments",
          links: ["contract"],
        },
        {
          id: "contract",
          icon: "FileSignature",
          title: { it: "Contratto", en: "Contract" },
          summary: { it: "Presa visione e conferma del contratto.", en: "Reading and confirming the contract." },
          today: {
            it: "Contratto gestito fuori dal sistema.",
            en: "Contract handled outside any system.",
          },
          system: {
            it: "Il contratto è allegato come file PDF generato dai dati; il candidato lo conferma, la gestione «Conferma contratto». Non è un documento legale.",
            en: "The contract is attached as a PDF generated from the record; the applicant acknowledges it, management selects “Confirm contract”. Not a legal document.",
          },
          actors: ["applicant", "management"],
          certainty: "confirmed",
          route: "/manage/contracts",
          links: ["checkin"],
        },
        {
          id: "checkin",
          icon: "KeyRound",
          title: { it: "Check-in: badge e chiavi", en: "Check-in: badge and keys" },
          summary: {
            it: "Accesso con badge elettronico più chiave fisica.",
            en: "Access with an electronic badge plus a physical key.",
          },
          today: {
            it: "Consegna di badge e chiavi, in orario di segreteria.",
            en: "Badge and keys are handed over, during secretariat hours.",
          },
          system: {
            it: "«Completa check-in» con checklist: il candidato diventa residente, il letto «occupato» e il Portale residenti si attiva. Nessuno sblocco remoto.",
            en: "“Complete check-in” with checklist: the applicant becomes a resident, the bed “occupied” and the Resident Portal activates. No remote unlock.",
          },
          actors: ["management", "applicant"],
          certainty: "confirmed",
          tools: ["Electronic badge", "Physical keys"],
          route: "/manage/applications",
          links: ["rent", "support"],
        },
      ],
    },
    {
      id: "stay",
      icon: "Home",
      title: { it: "5. Soggiorno", en: "5. Residency" },
      summary: {
        it: "La vita quotidiana: pagare, chiedere aiuto, riparare, essere informati.",
        en: "Daily life: paying, asking for help, repairs, staying informed.",
      },
      today: {
        it: "Servizi di pulizia e manutenzione esistenti; lavanderia con Satispay e terminali carta; richieste per email e Instagram.",
        en: "Existing cleaning and maintenance services; laundry via Satispay and card terminals; requests by email and Instagram.",
      },
      system: {
        it: "Portale residenti mobile-first con assistente (regole a parole chiave, nessuna AI reale) collegato all'Inbox e alle Operazioni.",
        en: "Mobile-first Resident Portal with an assistant (keyword rules, no real AI) linked to the Inbox and Operations.",
      },
      actors: ["resident", "management", "service"],
      certainty: "confirmed",
      route: "/resident",
      children: [
        {
          id: "rent",
          icon: "Euro",
          title: { it: "Affitto mensile", en: "Monthly rent" },
          summary: { it: "Bonifico + prova di pagamento + verifica.", en: "Transfer + proof of payment + verification." },
          today: {
            it: "Bonifico bancario mensile, controllato dalla segreteria.",
            en: "Monthly bank transfer, checked by the secretariat.",
          },
          system: {
            it: "Storico per mese con date e stati, pulsante «Paga» con le coordinate bancarie; promemoria automatici 7 giorni prima, il giorno della scadenza e ogni giorno dopo. Senza bonifico dopo 5 giorni lavorativi il pagamento è scaduto.",
            en: "History by month with dates and statuses and a “Pay” button with bank details; automatic reminders 7 days before, on the due date and every day after. With no transfer after 5 working days the payment becomes overdue.",
          },
          actors: ["resident", "management"],
          certainty: "confirmed",
          tools: ["Bank transfer"],
          route: "/resident/payments",
        },
        {
          id: "support",
          icon: "MessagesSquare",
          title: { it: "Comunicazione e assistenza", en: "Communication and support" },
          summary: { it: "Domande frequenti e richieste dirette alla segreteria.", en: "Frequent questions and direct requests to the secretariat." },
          today: {
            it: "Email e Instagram; risposte nell'orario di segreteria lun–ven 09:00–14:00.",
            en: "Email and Instagram; replies during secretariat hours Mon–Fri 09:00–14:00.",
          },
          system: {
            it: "L'assistente risponde a Wi-Fi, lavanderia, orari, accessi, affitto; il resto va nell'Inbox condivisa.",
            en: "The assistant answers Wi-Fi, laundry, hours, access, rent; everything else goes to the shared Inbox.",
          },
          actors: ["resident", "management"],
          certainty: "confirmed",
          route: "/resident/messages",
          links: ["maintenance"],
        },
        {
          id: "maintenance",
          icon: "Wrench",
          title: { it: "Manutenzione", en: "Maintenance" },
          summary: { it: "Dal guasto segnalato alla risoluzione confermata.", en: "From reported fault to confirmed resolution." },
          today: {
            it: "Esiste già un servizio di manutenzione; le segnalazioni arrivano per email o messaggio.",
            en: "A maintenance service already exists; reports arrive by email or message.",
          },
          system: {
            it: "Segnalazione con categoria e foto simulata → richiesta e attività collegata → assegnata → in corso → risolta, con stato sincronizzato per il residente.",
            en: "Report with category and simulated photo → request and linked task → assigned → in progress → resolved, with status synced to the resident.",
          },
          actors: ["resident", "management", "service"],
          certainty: "confirmed",
          route: "/manage/operations",
        },
        {
          id: "cleaning",
          icon: "SprayCan",
          title: { it: "Pulizie", en: "Cleaning" },
          summary: { it: "Servizio già attivo.", en: "Service already in place." },
          today: {
            it: "Il servizio di pulizia esiste; frequenza e zone vanno confermate.",
            en: "A cleaning service exists; frequency and areas to be confirmed.",
          },
          system: {
            it: "Trattato come attività interne nelle Operazioni; nessuna pianificazione dedicata.",
            en: "Handled as internal tasks in Operations; no dedicated scheduling.",
          },
          actors: ["service", "management"],
          certainty: "assumed",
          route: "/manage/operations",
        },
        {
          id: "laundry",
          icon: "WashingMachine",
          title: { it: "Lavanderia", en: "Laundry" },
          summary: { it: "Pagamento con Satispay e carta.", en: "Pay with Satispay and card." },
          today: {
            it: "Lavatrici a pagamento con Satispay e terminali carta.",
            en: "Paid machines using Satispay and card terminals.",
          },
          system: {
            it: "Solo informazioni nella guida; nessuna integrazione di pagamento.",
            en: "Information only in the guide; no payment integration.",
          },
          actors: ["resident"],
          certainty: "confirmed",
          tools: ["Satispay", "Card terminals"],
          route: "/resident/guide",
        },
        {
          id: "access",
          icon: "DoorOpen",
          title: { it: "Accessi e regole della casa", en: "Access and house rules" },
          summary: { it: "Badge, chiavi e informazioni di arrivo.", en: "Badges, keys and arrival information." },
          today: {
            it: "Badge elettronico e chiavi fisiche.",
            en: "Electronic badge and physical keys.",
          },
          system: {
            it: "Istruzioni nella scheda alloggio. Il sistema non apre porte né gestisce i badge.",
            en: "Instructions on the accommodation page. The system does not open doors or manage badges.",
          },
          actors: ["resident"],
          certainty: "confirmed",
          route: "/resident/accommodation",
        },
        {
          id: "announce",
          icon: "Megaphone",
          title: { it: "Avvisi alla casa", en: "House announcements" },
          summary: { it: "Comunicazioni dalla gestione ai residenti.", en: "Notices from management to residents." },
          today: {
            it: "Comunicazioni generali via email.",
            en: "General notices by email.",
          },
          system: {
            it: "La gestione pubblica un avviso; compare nel Portale residenti con un contatore non letto nel menu e l'avviso evidenziato finché non lo si apre.",
            en: "Management publishes a notice; it appears in the Resident Portal with an unread counter in the menu and the notice highlighted until opened.",
          },
          actors: ["management", "resident"],
          certainty: "assumed",
          route: "/manage/announcements",
        },
      ],
    },
    {
      id: "exit",
      icon: "LogOut",
      title: { it: "6. Rinnovo e uscita", en: "6. Renewal and move-out" },
      summary: {
        it: "Prorogare, anticipare l'uscita o chiudere il soggiorno.",
        en: "Extending, leaving early or closing the stay.",
      },
      today: {
        it: "Richieste gestite caso per caso dalla segreteria.",
        en: "Requests handled case by case by the secretariat.",
      },
      system: {
        it: "Richieste strutturate che aggiornano contratto e occupazione, senza finalizzare nulla a livello legale.",
        en: "Structured requests that update contract and occupancy, without finalising anything legally.",
      },
      actors: ["resident", "management"],
      certainty: "assumed",
      route: "/resident/renewal",
      children: [
        {
          id: "renewal",
          icon: "CalendarPlus",
          title: { it: "Proroga del contratto", en: "Contract extension" },
          summary: { it: "Il residente chiede una nuova data di fine.", en: "The resident asks for a new end date." },
          today: {
            it: "Richiesta via email e verifica manuale della disponibilità del letto.",
            en: "Request by email and a manual check on whether the bed is free.",
          },
          system: {
            it: "La gestione vede se il letto è libero fino alla data; se c'è un conflitto, la proroga è rifiutata. Se approvata, aggiorna fine contratto e timeline.",
            en: "Management sees whether the bed is free until that date; a conflict blocks it. If approved, it updates contract end and the timeline.",
          },
          actors: ["resident", "management"],
          certainty: "confirmed",
          route: "/manage/contracts",
          links: ["availability"],
        },
        {
          id: "early",
          icon: "DoorClosed",
          title: { it: "Uscita anticipata", en: "Early departure" },
          summary: { it: "Il residente comunica una partenza prima della scadenza.", en: "The resident announces leaving before the end date." },
          today: {
            it: "Comunicazione per email; condizioni da verificare.",
            en: "Communication by email; terms to verify.",
          },
          system: {
            it: "Richiesta di cambio soggiorno approvata dalla gestione; la data di uscita aggiorna l'occupazione.",
            en: "Stay-change request approved by management; the departure date updates occupancy.",
          },
          actors: ["resident", "management"],
          certainty: "confirmed",
          route: "/manage/contracts",
          links: ["handback"],
        },
        {
          id: "handback",
          icon: "PackageCheck",
          title: { it: "Check-out e riconsegna", en: "Check-out and key return" },
          summary: { it: "Badge e chiavi restituiti, stanza ispezionata.", en: "Badge and keys returned, room inspected." },
          today: {
            it: "Da confermare con Ravimm (procedura di riconsegna e ispezione).",
            en: "To confirm with Ravimm (return and inspection procedure).",
          },
          system: {
            it: "Il Portale residenti mostra le istruzioni di check-out. La restituzione del deposito non è simulata.",
            en: "The Resident Portal shows check-out instructions. Deposit return is not simulated.",
          },
          actors: ["resident", "management", "service"],
          certainty: "assumed",
          route: "/resident/guide",
          links: ["availability"],
        },
      ],
    },
    {
      id: "control",
      icon: "LayoutDashboard",
      title: { it: "7. Controllo e back-office", en: "7. Control and back-office" },
      summary: {
        it: "La vista trasversale che tiene insieme le sei fasi.",
        en: "The cross-cutting view that holds the six stages together.",
      },
      today: {
        it: "Informazioni distribuite tra email, bonifici, file e memoria del personale.",
        en: "Information spread across email, bank transfers, files and staff memory.",
      },
      system: {
        it: "Ogni indicatore è calcolato dai dati condivisi, mai scritto a mano.",
        en: "Every metric is computed from the shared data, never hardcoded.",
      },
      actors: ["management"],
      certainty: "confirmed",
      route: "/manage",
      children: [
        {
          id: "overview",
          icon: "Gauge",
          title: { it: "Panoramica e briefing", en: "Overview and briefing" },
          summary: { it: "Priorità del giorno e metriche in tempo reale.", en: "Today's priorities and live metrics." },
          today: {
            it: "Il quadro si ricostruisce a mano.",
            en: "The picture is rebuilt by hand.",
          },
          system: {
            it: "Dashboard con briefing espandibile, priorità ordinate per urgenza, piantina degli appartamenti (verde libero, grigio occupato, rosso fuori servizio) ed eventi.",
            en: "Dashboard with an expandable briefing, priorities ranked by urgency, an apartment overview (green free, grey occupied, red out of service) and events.",
          },
          actors: ["management"],
          certainty: "confirmed",
          route: "/manage",
        },
        {
          id: "occupancy",
          icon: "Grid3x3",
          title: { it: "Occupazione 18 · 36 · 44", en: "Occupancy 18 · 36 · 44" },
          summary: { it: "Letti occupati = contratti attivi = residenti.", en: "Occupied beds = active contracts = residents." },
          today: {
            it: "Il registro delle occupazioni vive fuori dal sistema.",
            en: "The occupancy record lives outside the system.",
          },
          system: {
            it: "Timeline Appartamento → Camera → Posto letto e mappa per piano; ogni modifica alle fasi precedenti aggiorna qui, con gli stessi colori della dashboard.",
            en: "Apartment → Room → Bed timeline and a floor map; every change in earlier stages updates it here, with the same colors as the dashboard.",
          },
          actors: ["management"],
          certainty: "confirmed",
          route: "/manage/occupancy",
          links: ["availability"],
        },
        {
          id: "payments-ops",
          icon: "ReceiptText",
          title: { it: "Riconciliazione pagamenti", en: "Payment reconciliation" },
          summary: { it: "Abbinare bonifici e scadenze.", en: "Matching transfers and due dates." },
          today: {
            it: "La segreteria confronta l'estratto conto con le scadenze.",
            en: "The secretariat compares the bank statement with due dates.",
          },
          system: {
            it: "Verifica solo con ricevuta, promemoria, rifiuto con motivo, annullamento della conferma e riemissione; storico per mese con ricerca per nome, camera e data. Nessun collegamento bancario.",
            en: "Verification only with a receipt, reminders, declining with a reason, cancelling a confirmation and re-issuing; history by month with search by name, room and date. No bank connection.",
          },
          actors: ["management"],
          certainty: "confirmed",
          route: "/manage/payments",
        },
        {
          id: "tasks",
          icon: "ListChecks",
          title: { it: "Attività interne", en: "Internal tasks" },
          summary: { it: "Cose da fare per staff e servizi.", en: "To-dos for staff and services." },
          today: {
            it: "Compiti tenuti a mente o in messaggi sparsi.",
            en: "Tasks held in memory or scattered messages.",
          },
          system: {
            it: "Le attività nascono dagli eventi (richieste, documenti, pagamenti, messaggi, scadenze), con urgenza automatica (Urgente → Bassa) e stato che avanza da solo; si trascinano tra le colonne e aprono direttamente il punto dove agire.",
            en: "Tasks are created by events (inquiries, documents, payments, messages, deadlines) with automatic urgency (Urgent → Low) and a status that advances on its own; they drag between columns and open the exact place to act.",
          },
          actors: ["management", "service"],
          certainty: "assumed",
          route: "/manage/operations",
        },
        {
          id: "overrides",
          icon: "ClipboardCheck",
          title: { it: "Modifiche manuali e tracciabilità", en: "Manual overrides and audit trail" },
          summary: {
            it: "Chi ha cambiato cosa, e come tornare indietro.",
            en: "Who changed what, and how to step back.",
          },
          today: {
            it: "Le correzioni si fanno a mano e di solito non lasciano traccia.",
            en: "Corrections are made by hand and usually leave no trace.",
          },
          system: {
            it: "Il cambio manuale di fase chiede conferma, è registrato a nome dell\'operatore nelle attività recenti e si può annullare finché è l\'ultimo evento.",
            en: "A manual stage change asks for confirmation, is recorded under the operator\'s name in recent activity and can be reverted while it is the latest event.",
          },
          actors: ["management"],
          certainty: "assumed",
          route: "/manage/applications",
        },
        {
          id: "alerts",
          icon: "Megaphone",
          title: { it: "Notifiche e non letti", en: "Notifications and unread markers" },
          summary: {
            it: "Ogni nuova azione che riguarda una persona le arriva nel punto giusto.",
            en: "Every new action that concerns someone reaches them in the right place.",
          },
          today: {
            it: "Aggiornamenti via email, spesso persi tra i messaggi.",
            en: "Updates by email, often lost among messages.",
          },
          system: {
            it: "Contatori non letti nel menu (gestione e residente) ed elementi evidenziati in giallo finché non vengono aperti; candidati e residenti hanno una campanella.",
            en: "Unread counters in the menu (management and resident) and items highlighted in yellow until opened; applicants and residents have a notification bell.",
          },
          actors: ["management", "applicant", "resident"],
          certainty: "assumed",
          route: "/manage",
        },
      ],
    },
  ],
};

export function flatten(node: ProcessNode, out: ProcessNode[] = []): ProcessNode[] {
  out.push(node);
  node.children?.forEach((c) => flatten(c, out));
  return out;
}
