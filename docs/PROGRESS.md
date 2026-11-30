# Residence OS — Progress

Last updated: 2026-11-30 (mobile layout: burger menu on phones)

## Mobile layout (branch `claude/mobile-layout-menu-phone-96a60f`)

- [x] Shared `MobileNav` (`src/components/layout/mobile-nav.tsx`): burger button (44px, `md:hidden`) and a left sheet portaled to `<body>` (above the role switcher). Closes on item click, backdrop, close button, Escape and any route change; locks page scroll while open. Unread counts shown per item and as a dot on the burger.
- [x] Applicant: the horizontally scrolling pill strip is now desktop-only; on phones the header is burger + logo + current page name. Nav items got Lucide icons.
- [x] Resident: bottom tab bar removed (8 items did not fit); burger + current page name in the header, unread badges kept in the sheet. The role switcher no longer needs the `bottom-20` offset.
- [x] Manage: the sidebar was hidden on phones with no replacement; the topbar now has the burger with the same items (`manageNav`, `useManageNavCounts` exported from `manage-sidebar.tsx`). Manage pages themselves were not reworked.
- Verified on the production build at 375x812: every `/applicant/*` and `/resident/*` route plus `/manage` has no horizontal overflow (iframe crawl, element bounds); menu open, item navigation, Escape close and scroll unlock checked by hand on applicant, resident and manage; desktop layout unchanged. Typecheck and eslint clean. Not verified: EN labels on phone, real iOS/Android devices (safe-area), tablet widths, manage pages on phones beyond the overview.
- [x] Entry screen figures on phones: 3 + 2 on a 6-column grid, the second row centred (desktop keeps 5 in a row).
- [x] Manage overview on phones: Daily priorities, Upcoming events, Recent activity and Apartment occupancy start collapsed to their title with an item count (`CollapsibleCard`, `src/components/ui/collapsible-card.tsx`); always open from `md`.
- [x] Occupancy timeline: the sticky bed label sits above booking bars (`z-[5]` vs `z-[2]`), so bars no longer slide over room names when scrolling sideways.
- [x] Residents, Contracts and Payments tables: the name / payer column stays pinned while the table scrolls sideways. Rows use opaque colours (selected/hover tints via `color-mix`) and the pinned cell inherits them. Contracts: only the table scrolls, title and search stay in view. Payments stat cards are a 2x2 grid on phones.
- [x] Application drawer on phones: the single-column grid let rows shrink (`min-h-0` in a fixed-height dialog), so the management panel was drawn over contact and accommodation; `min-h-0` is now `md:` only and the column is `minmax(0,1fr)`.
- Verified at 375x812 on the production build: pinned cells stay at the left edge after scrolling 300px, no page overflow, drawer sections stacked without overlap; desktop drawer and overview unchanged.
- [x] Occupancy calendar uses the map colours: free time from today on is light green (`FREE_TRACK_CLASS`), occupied bars grey, stays ending within 14 days sky (`DEPARTING_BAR_CLASS`, same window as the map), reserved orange, out of service red. The map legend is now `OccupancyLegend` and also sits under the calendar. Verified at 1280x800 and 375x812; no stay in the seed ends within 14 days of the demo date, so the sky bar was not seen on screen.
- [x] Manage inbox on phones (below `lg`) works like a messenger: the list fills the screen, a tapped chat opens full screen with a back button to the list, and the context column is hidden. The name in the chat header (all widths) opens the contact: resident detail for residents, the application drawer for applicants, or a no-data-yet card for a first contact; closing it returns to the chat. `ResidentDetailDrawer` moved unchanged to `src/components/manage/residents/resident-detail-drawer.tsx` so Residents and Inbox share it.
- Verified at 375x812: all six seed conversations open the right contact (2 residents, 4 applications) and return to the chat; back returns to the list; desktop three-column inbox and the Residents drawer unchanged. Not verified on screen: the no-data-yet card (every seed conversation is linked to a resident or application).
- [x] First-contact pipeline for non-website channels: Integrations creates an email or Instagram first contact as a conversation only (`screening: "pending"`, `lead`). Inbox shows a spam filter (accept, or ignore with two confirmations, which deletes the conversation, its messages and notices), then after acceptance a **Send applicant portal link** button with confirmation. The link message opens `/applicant/welcome?invite=…`, a form without the portal menu (name, email, phone, citizenship as ISO code, stay dates, status, reason for the stay: study / Erasmus / work / other + text). Submitting creates the applicant (`stayReason`, `stayReasonNote`) and a `new_inquiry` application, links the conversation, and notifies `/manage/applications?id=…`. The reason is shown in the application drawer and the applicant profile. Store key `residence-os-ravenna-v9`.
- [x] Yellow marker fix: new applications were not highlighted because their only notice pointed to the inbox; the website simulator and the portal form now also notify the application itself.
- [x] Browser tab icon: `src/app/icon.svg` (green ring under the orange roof, from the logo) replaces the default `favicon.ico`.
- Verified on the production build: website request yellow in Applications; Instagram first contact → ignore (both confirmations, contact gone) and → accept, reply, send link, form at 375px (validation, then submit) → `/applicant` shows Marta, Applications row yellow, Inbox contact opens the application with the reason; email first contact creates no applicant; a used invite link shows the invalid message; EN labels in the inbox. Not verified: a real tab screenshot of the icon (the `<link rel=icon href=/icon.svg>` is in the head).
- Build note: this worktree has no own `node_modules`; Turbopack refuses modules outside the project root, so the check build used a temporary `turbopack.root` (not committed).


## Demo blockers (branch `fix/demo-blockers`)

### Implemented

- [x] `/resident` crash (React #185): `getActiveResidentContext` returns a cached object per store state (`WeakMap`), so the selector is referentially stable while the state is unchanged.
- [x] Demo switcher: the fixed wrapper (18rem wide even when collapsed, `z-50`, later in the DOM than the `z-50` drawer overlay) swallowed clicks near the bottom-right. The wrapper and the toggle row are now `pointer-events-none`; only the toggle button and the open panel are `pointer-events-auto`. Position is unchanged.
- [x] One demo clock, `src/lib/demo-clock.ts` (`DEMO_TODAY_ISO` = 2026-12-01, `DEMO_TODAY`, `demoDateIso`, `demoNow`, `demoNowIso`). Used by selectors, occupancy page and timeline, contracts, residents, payments, store timestamps (`nowIso`), resident message timestamps, inquiry extraction and the Erasmus/email simulators. Month rent received is now a rolling 30 days from the demo date.
- [x] Seed dates shifted +1 year (177 ISO values plus contract/receipt text); the stay-extension loop at the end of `createSeedState` is removed (no longer needed). Defaults in new-application form, renewal page and bed drawer shifted to match. Storage key bumped to `residence-os-ravenna-v7`. Inventory unchanged: 18 / 36 / 44. Seed address untouched.

### Verification

- `npm run typecheck`, `npx eslint` on all changed files (0 errors; a pre-existing config warning for non-JS files), `npm run build` all passed after the final edit. They were run once together at the end, not after each fix.
- Production build (`next start`): all 10 `/resident` routes render, no console errors.
- Golden path (Clara Novak, app-06, `Contratto pronto`): Conferma contratto, then Completa check-in via real pointer click at a 1440×900 emulated viewport; application became `checked_in`, a resident was created, activity timestamps read `2026-12-01T…`. The pane crops the emulated viewport, so the overlay was also confirmed with `elementFromPoint` (button hit; wrapper has `pointer-events: none`).
- `/manage`, `/manage/contracts`, `/manage/payments`, `/manage/occupancy` (today = 1 dic 2026, Oggi marker), `/applicant` render without console errors.
- Not verified: dev-mode (`next dev`) run, creating a brand-new application from the applicant side through to check-in, the switcher expanded panel over the drawer, other viewports, and the switch to the newly created resident in `/resident`.
- Note: overview shows 0 imminent arrivals / expiring contracts because seed ends are 60+ days from 2026-12-01 (same relative offsets as before the shift).

### Language separation (EN fully English, IT fully Italian)

- [x] Record content (seed text, notifications, announcements, tasks, maintenance, conversations, documents, activity labels, required documents) is translated through `src/lib/i18n/content.ts`. The store applies it on `setLocale`, on persisted-state merge and on reset, so switching language rewrites known strings in both directions. Text typed by users is never touched. `resetDemoData` now keeps the current language.
- [x] Activity log and application timeline are also localized at render time (new events are written in English by store actions).
- [x] Raw enum values (status, payment type, document category, room type, stay-change type) now go through `src/lib/i18n/enum-labels.ts` in resident pages, manage payments filter, contracts and residents.
- Verified (dev server, iframe crawl of every route in EN and IT with Italian/English word lists, plus application drawer, resident drawer and apartment dialog): no Italian text remains in EN; no English prose remains in IT except file names and references. Not verified: strings that only appear after actions (new messages created in the other language), the assistant replies, AI draft replies (intentionally follow the sender language).

### Presentation readiness pass

- Italian pass (production build, clean data): full path offer → documents → approval → deposit proof → verification → contract → check-in → resident portal, plus a crawl of all routes for English text. Fixed the check-in checklist (applicant arrival page and manage operations), now localized. Known cosmetic: some activity-log details show raw ids (`app-02`, `pay-…`, an email).
- [x] Page is hidden until the persisted store has hydrated plus two frames (`AppProviders`), so seed data (Italian, Elena) no longer flashes before the saved state.
- [x] Uploaded document names no longer end in `-demo`; the daily briefing uses correct singular/plural; Omar Haddad arrives 2026-12-15 and Giulia Ferretti leaves 2027-01-15 so the overview shows an upcoming arrival and departure; check-in creates the first pending rent for the new resident. Storage key is now `residence-os-ravenna-v7`.
- Verified on the production build (`next start`) in EN: offer accept, 4 documents, approve, deposit proof, verify deposit, confirm contract, check-in by real click, resident portal (Jonas, upcoming rent 1 Mar). Typecheck, lint and build pass. Not verified: the same path with Italian after the last change, 1920px and tablet widths, inbox AI reply, resident assistant.

### Entry screen (two states)

- [x] `/` is a full-screen darkened photo (`social-plaza`, 1200px) with a white logo, the tagline, the address line and a rectangular "Inizia / Start" button. Pressing it shrinks the logo and moves it up, fades the tagline out, and raises the three access channels and the property figures from the lower quarter to the middle (CSS transform/opacity only, respects reduced motion). Clicking the logo returns to the start state. Strings: `demo.start`, `demo.channels`, `demo.backToStart`.
- Verified on the production build at 800×600 and 375×812 (both states, IT). Not verified: EN text on the new screen, 1920px, and the animation frame by frame (checked mid-transition and end states).

### Entry screen critique fixes (Impeccable, top 3)

- [x] Visible "Torna all'inizio / Back to start" control (top-left) plus Escape; the logo still returns too and now has a focus ring.
- [x] The hidden panel is `inert` instead of `aria-hidden` + `tabIndex`; focus moves to the first channel after "Inizia" and back to "Inizia" on return.
- [x] Small text over the photo: labels 12px at 90% white with a soft text shadow, operator line fully white, scrim middle 65 → 70%. The detector's low-contrast finding on the start state is gone at 1440x900 and 390x844.
- Start transition: in one motion the logo drives up to the top edge while shrinking (to about 45%), and the channels and figures float up from the lower part of the screen (bottom-first cascade: figures, divider, buttons, label); the tagline fades out first. About 2s, going back is fast and simultaneous. Transform/opacity only, `motion-reduce` keeps it instant.
- Entry screen: channels, label and figures sit in a darker panel (60% black, hairline border) that fades in with the rise. Hover/focus on the buttons now turns text and icon black on the white fill. Root cause of the old white-on-white: the unlayered `a { color: inherit }` in `globals.css` beat Tailwind's layered `hover:text-*`, so the fix uses the important modifier (`hover:text-black!`). Any other link that sets a hover text color has the same trap.
- Manage overview: apartment occupancy tiles are square (code, large count, bed dots); 3 columns on phones, 6 from `sm`, 9 from `xl` (two rows of 9).
- Manage drawers: label/value rows are no longer pushed to opposite edges. Resident drawer (Overview, Accommodation, Contract) and the application panel (Contacts, Accommodation) use a left-aligned two-column grid (label column as wide as the longest label, 24-32px gap, value left-aligned), so a label and its value read as one line.
- Resident drawer no longer jumps when switching tabs: the centered modal now has a fixed height (`Drawer` prop `stableHeight`, `min(90vh, 46rem)`), so the header and tab bar stay put and only the body scrolls. `Tabs` use one font weight and an inset-shadow underline (no border), so a tab never changes size or adds a vertical scrollbar.
- Applicant portal desktop layout (phones keep the single column): `PortalShell` header is always 6xl wide and only the routes listed in `wideRoutes` (`/applicant`, `/offer`, `/documents`, `/arrival`) use the 6xl content width; Payments, Contract, Messages and Profile stay a centered narrow column. Home: hero, then the progress stepper as one horizontal row, then application and latest message side by side. Documents: two-column card grid. Offer: gallery and accept/decline on the left, rent/deposit, services and conditions on the right. Arrival: two balanced columns. Verified at 1440x900 and 375px (no horizontal overflow).
- No visible AI mentions: the "AI" badge on drafted messages, "Bozza AI / Draft AI reply", "Suggerimenti AI", "Briefing AI giornaliero" and the sparkle icons are gone (neutral labels "Bozza risposta / Draft reply", "Suggerimenti / Suggestions", "Briefing giornaliero / Daily briefing", pen and lightbulb icons; activity label "Approved draft"). Internal code names (`simulated-ai.ts`, `aiDraft`) are unchanged. Browser state saved before this change may still show the old "Approved AI reply" activity text until Reset data.
- Task urgency and automation (branch `feat/task-priority`):
  - `src/lib/task-priority.ts` holds the ranking table (`TASK_RULES`): overdue payment, payment proof, accepted offer and check-in prep are High; documents uploaded, contract ready, new application, messages, stay changes and check-out prep are Medium; maintenance takes the request priority. Urgency then moves with the due date against the demo clock: overdue +2 levels, due today +1, more than 14 days away -1 (levels Low / Medium / High / Urgent). Staff can pin a level by hand; "Automatic" hands it back to the rules.
  - `src/lib/task-automation.ts` compares the previous and next store state after every change (subscriber in the store, skipped while persisted state loads and during Reset data). Events create tasks (deduplicated per record): new application, accepted offer, document uploaded for review, payment proof, applicant/resident message, contract ready. Staff actions move them forward, never back: reading a message starts it, a reply ends it; approving documents, verifying a payment, confirming the contract, check-in, stay-change review and a resident leaving close their tasks. Overdue rent, upcoming check-in (7 days) and check-out (14 days) tasks come from `syncScheduledTasks` once state is loaded.
  - Operations board: drag a card between To do / In progress / Done (native drag and drop; the drawer status select stays as the keyboard alternative), cards sorted by urgency, priority filter, priority and due date in list view, "Automatic · reason" in the task drawer. The overview "Daily priorities" card shows the six most urgent open tasks.
  - Seed tasks carry triggers; browser state saved earlier keeps working (trigger inferred from category) but shows seed due dates until Reset data.
- Not done by choice: "Ruoli" panel on the entry screen, copy fixes ("Workspace gestione", "Doppia"), warmer photo tone. Critique snapshot: `.impeccable/critique/`. Note: `npm run lint` now reports ~93 warnings (0 errors) from the installed `.claude/skills/impeccable` scripts.

### Missing documents column (branch `feat/missing-docs-column`)

- [x] One canonical list of document types in `src/lib/document-types.ts` (`passport`, `codice_fiscale`, `enrollment`, `proof_of_funds`, `guarantor`, `visa`) with IT/EN label, short code (ID, CF, ENR, FUN, GUA, VISA) and category. `DOCUMENT_REQUIREMENTS` (applicant checklist) is derived from it. `Application.missingDocuments` now stores these keys instead of free text; seed values, store actions (new application, simulators, accept offer, reminder text) and the contracts page use them. Storage key is now `residence-os-ravenna-v8` (old browser state is discarded).
- [x] `getApplicationDocChecklist` / `summarizeDocChecklist` (`src/lib/applicant.ts`) derive each application's checklist from `missingDocuments` plus its uploaded files: no file or rejected = missing, pending/submitted = under review, approved = uploaded.
- [x] Table cell: single-line badge, green check "Complete / Completi" or amber "N of M missing / N su M mancanti"; rows are a fixed 48px with no wrapping. Hover or keyboard focus opens the full checklist (portal tooltip with icon, canonical label, code, status word, file name and review note); `aria-label` lists the missing documents.
- [x] Application side panel shows the same checklist with a summary. Kanban cards show "N missing".
- [x] Column header is a sort button (most missing first, then fewest first, then pipeline order; `aria-sort`), and a "Missing docs / Doc mancanti" toggle with a count filters table and kanban.
- Seed corrections: Sofia's list is now only the passport (her enrollment file is under review) and Yuki's only the enrollment (her passport file is under review), so the badge and the panel agree. Files that are not applicant requirements (e.g. the accommodation offer) are no longer listed in the panel's Documents section.
- Verified (production build, Italian and English): typecheck, `eslint src` and build pass; rows 48px at 1440x900; sort cycle, filter toggle and combined filter+sort; tooltip opens on real hover and stays inside the viewport; panel checklist in EN; applicant upload flow keeps `missingDocuments` in sync (4 → 0). Not verified: tooltip on touch devices, screen-reader output, 1920px.

## Property media

### Implemented

- [x] Local brand, architecture, room and facility photographs in `public/images/via-marconi/` (JPEG/PNG originals plus WebP used at runtime)
- [x] Shared registry `src/lib/property-media.ts` with bilingual alt text, sources, attribution and room-type galleries
- [x] Management: logo in the sidebar, compact overview identity card, room-type thumb in applications and resident profiles, gallery in the occupancy drawer, labeled property-context photo on operations
- [x] Applicant: social-plaza welcome, room-type offer gallery, wayfinding and corridor on arrival, verified address and secretariat contacts, welcome photo after check-in
- [x] Resident: welcome photo uses the active resident room-type preview (single/twin), accommodation gallery, facility cards in the guide (laundry stays an icon), assistant image cards for study room, coffee and navigation
- [x] Demo entry uses the property photo as a full-width background, with the logo centered at the top and a soft light wash behind the logo and the single-line caption
- [x] Source record in `docs/MEDIA_SOURCES.md`
- [x] Verified property address, email and phone overlaid onto persisted demo state without resetting other records

### Verification

- TypeScript `tsc --noEmit` and ESLint on the edited files passed.
- Browser check at 1440×900: management overview shows the logo, the skylight common-space photo and the store metrics (18 / 36 / 44) while KPIs stay in view.
- Browser check at 390×844 and 375×812: applicant welcome photo loads and the next action sits inside the first screen (bottom around 516px on an 812px height). Resident guide photos for study room, social plaza, lounge, coffee, wayfinding and corridor load; the laundry file is not rendered.
- Changing the new-application room type from single to twin switches the preview from `single-room.webp` to `twin-room.webp`.
- The dev overlay reported hydration mismatches caused by inspection attributes (`data-cursor-ref`) and once hit a maximum update depth while that overlay was open. Reloading the resident and guide pages rendered the content and images.
- Resident portal pages select `getActiveResidentContext`. That selector builds a new object on every read, which React 19 treats as an uncached `getSnapshot` and loops until "Maximum update depth exceeded". The result is now cached with a `WeakMap` keyed by the store state object, so an unchanged store returns the same snapshot.
- Removed presentation-facing “demo / prototype / fictional / simulated” disclaimers from i18n copy, badges, page notes, guide/assistant text, document previews and integration labels. The floating role switcher remains for switching personas during the walkthrough.
- Occupancy map at 1440 and 1280: 18 apartment tiles, 36 rooms / 44 bed indicators in the map summary, apartment selection opens the detail panel, bed Details opens the enriched drawer; IT/EN labels switch with locale.
- Apartment detail dialog redesign (browser verification, no Playwright dependency added): 1440×900 two-column gallery + ops overview with Rooms & Residents table; 1280×800 same layout; 390×844 single-column ops-first + compact room rows; A01 fully occupied + Contracts/Maintenance tabs; A07 vacant (Available / Assign, no empty “Not listed” fields); A14 twin beds grouped (A14-2 · A14-2A/B); gallery thumbnails + lightbox; resident links to `/manage/residents?id=…`; room Details opens bed drawer above the dialog; View Calendar switches to timeline. `tsc --noEmit` and ESLint on edited files passed.
- Occupancy Gantt timeline: Calendario is full-width with continuous named booking bars, sticky date header/labels, zoom 30d/month/90d, filters popover, Find a bed, expand/collapse, collapsible arrivals/departures; demo clock 2026-12-01; click bed row opens BedDrawer. `tsc --noEmit` and ESLint passed.
- Occupancy radical UI simplification: page hierarchy is title + inline summary + one toolbar + timeline; removed breadcrumbs, store/demo copy, permanent filter card, KPI cards, duplicated Today/search, permanent arrivals accordion, room header rows for singles, resident names in the left column; soft tinted booking bars; filters + floor in popover with active count; arrivals/departures as popover; Find a bed primary. Browser verify 1440×900 and 1920×1080 (Cursor browser; no Playwright package in repo). `tsc --noEmit` and ESLint passed.
- Scalable occupancy timeline engine: shared geometry for Giorno|Settimana|Mese|Anno (segmented control, default Mese); academic year origin (Sep–Aug, configurable); precise date positioning + clip/continuation; adaptive booking labels; tooltips with rent; collapsed apartment aggregates; Ctrl+wheel mode cycle; overflow for arrivals/expand. Verified Day/Week/Month/Year at 1920×1080, Year at 1440×900, Month/Week usable at 390×844. `tsc --noEmit` and ESLint passed.
- Center drawers widened to `min(92vw, 72rem)` (apps / residents / bed) and `56rem` / `40rem` for ops; removed conflicting `w-full` on center placement so widthClass applies.
- Application details redesigned as a compact two-column workspace (~80rem / 90vh): sticky header with avatar + pipeline stepper (`APPLICATION_PIPELINE`), independently scrollable info column (contact, compact room thumb + gallery, document rows, notes, activity timeline), persistent management panel with status/bed/AI suggestions and context-aware primary/secondary/overflow actions gated by store rules. `tsc --noEmit` and ESLint passed.

## Phase 0 — Foundation

### Implemented

- [x] Next.js App Router + TypeScript + Tailwind CSS project setup
- [x] Shared design tokens (`globals.css`) and utility helpers
- [x] shadcn-style UI primitives (Button, Badge, Card, Separator, Avatar, ScrollArea, DropdownMenu, Input, Textarea, Tabs, Drawer, StatusBadge)
- [x] Domain types (`src/lib/types.ts`)
- [x] Realistic interconnected mock seed (18 apartments / 36 rooms / 44 beds)
- [x] Zustand store with persist + `resetDemoData` + management / portal mutations
- [x] Italian default + English i18n foundation
- [x] Routes: `/`, `/manage`, `/applicant`, `/resident`
- [x] Floating demo role switcher + language switch + reset
- [x] Cursor context: `AGENTS.md`, `.cursor/rules/prototype.mdc`, docs/*

## Phase 1 — Management Workspace

### Implemented

- [x] Collapsible sidebar, property selector, global search, notifications, user profile, breadcrumbs
- [x] Overview dashboard with derived metrics, AI daily briefing, priorities, events, apartment occupancy, activity
- [x] Inbox three-column workspace (channels, AI draft reply, internal notes, context panel)
- [x] Applications table + Kanban pipeline with bed assign, offer, deposit verify, check-in
- [x] Occupancy timeline (default view): shared engine with Giorno|Settimana|Mese|Anno scales, clickable period → date picker, Today, sticky header/resource column, soft booking blocks with adaptive labels + tooltips, apartment→bed hierarchy (~176px sticky), filters (incl. year-origin month) + Find a bed, overflow for arrivals/expand; demo clock 2026-12-01; academic year default Sep–Aug
- [x] Occupancy Apartment Map (secondary Calendario/Mappa switch): Type 1 / Type 2 grids with circular bed status dots, date-based metrics, filters, compact apartment management dialog (≤1080px, sticky header, 16:10 gallery + ops overview, Rooms & Residents table/mobile rows, optional Contracts/Maintenance tabs from store data, View Calendar → timeline, expired-contract flags), enriched bed drawer above the modal; semantic occupancy colors (occupied green / available gray / reserved amber / out of service red); inventory grouping follows demo seed (A01–A10 singles, A11–A18 single+twin)
- [x] Residents directory + profile drawer tabs + `updateResident`
- [x] Contracts & documents hub (expirations, review queue, renewals / stay-change approval, demo preview)
- [x] Payments overview + manual bank-transfer verification (incl. resident proof_submitted)
- [x] Operations tasks + maintenance lifecycle + check-in checklist
- [x] Announcements create/publish (shared with resident portal)
- [x] Integrations page (demo / not configured / vendor unknown)
- [x] Settings page (property, locale, staff, inventory)
- [x] Simulated AI helpers (briefing, reply draft, bed suggestions, maintenance classification labels)

## Phase 2 — Applicant Portal

### Implemented

- [x] Applicant shell + journey surfaces (application, offer, documents, payments, messaging)
- [x] Shared pipeline from website inquiry through offer, documents, deposit, demo contract, and check-in

## Phase 3 — Resident Portal

### Implemented

- [x] Mobile-first resident shell with bottom navigation (Home, Requests, Messages, Documents, Profile); from `md` a left sidebar and `max-w-5xl` content replace the phone column / bottom tabs
- [x] Home: greeting, apartment/room, contract end, next rent, outstanding actions, announcement, active maintenance, quick actions; desktop uses a wider hero + two-column actions grid
- [x] My accommodation: apartment/room/bed, contract dates, facilities, address, check-in, badge instructions, house rules (no remote unlock)
- [x] Payments: next rent, history, balance, deposit, fictional IBAN, simulated proof-of-payment → management verify
- [x] Documents: contract, rules, handover, receipts + demo previews
- [x] Maintenance flow: categories, description, simulated photo, availability; creates shared request + linked task; comments + resolution confirm; sync with `/manage/operations`
- [x] Residence AI assistant: intent matching (Wi-Fi, laundry, Satispay, hours, access, rent, maintenance/heating → create request, check-out, renewal); no real AI API
- [x] Messages sync with management inbox
- [x] Renewal & departure requests → management contracts hub approval updates shared records (no legal finalization)
- [x] Announcements from management
- [x] Searchable residence guide with verified vs demo labels
- [x] Profile: info, language, notification prefs, demo persona switch
- [x] Shared store only (`stayChangeRequests`, maintenance comments, payment proof fields); persist after refresh

## Demo rehearsal

### Implemented

- [x] One Zustand store for management, applicant, and resident surfaces
- [x] Integration simulator: website application, incoming email, resident inquiry (idempotent personas)
- [x] Inbox extraction, availability-aware reply draft, offer message, document reminder
- [x] Management actions: approve documents, verify deposit, confirm demo contract, check-in
- [x] Resident assistant maintenance flow with linked task and status sync
- [x] Renewal approval blocked when the current bed is not free; dates feed occupancy
- [x] Collapsible demo switcher: role, persona, language, home, reset
- [x] Entry line: “One connected workspace for student housing.”
- [x] `docs/DEMO_GUIDE.md`

### Remaining (later)

- [ ] Charts (Recharts) where metrics benefit from visualization
- [ ] Richer empty/loading/error demo states
- [ ] Accessibility pass (focus, labels, keyboard)

## Notes for next agents

1. Read this file + other docs before coding.
2. Reuse `useResidenceStore` — do not create parallel mock sources.
3. Keep inventory counts exact (18 / 36 / 44).
4. Storage key: `residence-os-ravenna-v7` (reset demo if schema drifts).
5. Update this checklist when features ship.

## Workflow guards, deep links and unread markers

- Tasks open the place where the work is done (`src/lib/task-links.ts`): application drawer, resident, payment row, contract, inbox conversation, maintenance request. A "Details" button keeps the status drawer.
- Manual application stage changes go through a confirmation dialog, are logged under the active staff member (topbar switch) in Recent activity, and can be reverted while still the latest event.
- After the offer is sent the bed changes only through a request the applicant accepts or declines (`bedChangeRequests`); applicants upload documents only after accepting the offer; stage actions follow the applicant's step (offer reminder vs document reminder).
- Left-menu counters count unread manager notifications per category; inside the category the item is highlighted light yellow until clicked (`src/lib/nav-unread.ts`, `src/hooks/use-unread-targets.ts`). Notification links carry the record id.
- Overview: briefing card expands to the metric tiles; bed suggestions show one card per apartment with a selectable dot per bed.

- Process map (`/process-map`, data in `src/lib/process-map.ts`): brought in from the business-process-map branch, system texts updated for the current rules (offer and bed-change rules, document upload, payment verification and reminders, tasks, manual overrides, unread markers); a "Process map" button sits on the channel-selection screen.
