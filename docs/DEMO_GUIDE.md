# Residence OS — Demo guide

Frontend-only prototype for Via Marconi — A Student Place (Ravimm S.p.A.). Nothing here talks to WordPress, email, payments, access control, or an AI API. Shared records live in the browser (Zustand + `localStorage`, key `residence-os-ravenna-v4`).

## Start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The entry page is the demonstration home, not a public marketing site. Choose Management Workspace, Applicant Portal, or Resident Portal.

## Reset

Open the **Demo** control (bottom-right) and choose **Reset dati demo** / **Reset demo data**.

Reset restores the seed: 18 apartments, 36 rooms, 44 beds, and the original people. It also returns to the demo home. Refreshing the browser does **not** reset data; it keeps the current demo.

## Switch roles

The same **Demo** control:

- Management / Applicant / Resident — changes interface and keeps the store
- Applicant and resident dropdowns — fictional personas
- IT / EN
- Demo home

After check-in, the resident dropdown follows the new resident. For the support and renewal scripts, select **Elena Rossi** again.

## Scenario A — new application

1. Reset the demo.
2. Open **Management Workspace → Integrazioni**.
3. Choose **Simula richiesta dal sito**. The Erasmus message from Lea Hoffmann is stored as a WordPress conversation and a `new_inquiry` application.
4. In **Inbox**, open that thread. **Estrai dati** shows language, student profile, single room, Ravenna, February–June. The dates match the application.
5. Pick one of the free beds listed in the context panel (only beds free for those dates).
6. **Bozza risposta** drafts a reply that names that bed and its rent, or says nothing is free. **Approva e invia**.
7. Open **Candidature**, select Lea Hoffmann, and choose **Invia offerta**. The offer message is also written into the shared thread.
8. Demo control → Applicant → Lea Hoffmann. Accept the offer.
9. Upload the simulated documents.
10. Demo control → Management. In the application drawer, **Approva documenti** (or approve them one by one under Contratti).
11. **Verifica deposito**.
12. **Conferma contratto**.
13. **Completa check-in**.
14. Demo control → Resident. Lea’s apartment, room, and contract dates are the ones just assigned. Occupancy in **Gestione → Occupazione** shows the same bed as occupied.

## Scenario A2 — first contact by Instagram or email

1. **Integrazioni → Nuovo messaggio Instagram** (or **Nuova email in arrivo**). Only a conversation is created, marked **Da filtrare**; there is no applicant yet.
2. In **Inbox** the composer is replaced by the spam filter. **Ignora** asks twice and then deletes the contact. **Accetta conversazione** opens the composer.
3. Reply, then **Invia link portale candidati** (with confirmation). The link appears in the chat.
4. **Apri portale candidati** in that message switches to the applicant role and opens the form (name, contact, citizenship, dates, status, reason for the stay; no documents).
5. **Invia e continua** creates the applicant and a `new_inquiry` application. Back in Management, **Candidature** shows the new row in yellow, and the contact in Inbox opens that application.

Website requests (Scenario A) skip this: the site form already holds the data, so they go straight to **Candidature**, also in yellow.

## Scenario B — resident support

1. Demo control → Resident → **Elena Rossi**.
2. Open **Messaggi → Assistente**.
3. Send: `The heating is not working` (or `Il riscaldamento non funziona`).
4. After the short reading state, confirm creation of the request.
5. A maintenance request and a linked task are created.
6. Demo control → Management → **Operazioni**. Open the maintenance section, assign the request, then set it to in progress.
7. Back to Elena’s **Richieste**: status is in progress.
8. In Operations, set the request to resolved. The linked task moves to done.
9. Elena’s request shows resolved.

## Scenario C — contract renewal

1. As Elena, open **Rinnovo** and request an extension (default proposed date 31 January 2027, after her current end date).
2. Management → **Contratti**. The renewal row states whether her current bed is free until that date.
3. Approve only when the bed is free. A conflicting extension is refused.
4. Elena’s contract end date and move-out update. The occupancy timeline uses those dates.

## What is simulated

- AI extraction, reply drafts, document reminders, resident FAQ, maintenance classification, and the daily briefing — keyword rules and templates, with a short loading state
- Website, email, and resident “integrations” — buttons that insert mock records
- Document upload, deposit proof, and contract text — no files or legal documents are stored
- Payments, badges, laundry, and Satispay — labels only

## Known limits

- No backend, database, login, or live channel
- Refresh keeps local changes; only Reset restores the seed
- Inventory stays 18 / 36 / 44; do not add apartments in the demo
- Check-in and renewals update demo records only. They do not produce a contract or collect money
