# Residence OS — Progress

Last updated: 2026-11-25 (Via Marconi property media)

## Property media

### Implemented

- [x] Local brand, architecture, room and facility photographs in `public/images/via-marconi/` (JPEG/PNG originals plus WebP used at runtime)
- [x] Shared registry `src/lib/property-media.ts` with bilingual alt text, sources, attribution and room-type galleries
- [x] Management: logo in the sidebar, compact overview identity card, room-type thumb in applications and resident profiles, gallery in the occupancy drawer, labeled property-context photo on operations
- [x] Applicant: social-plaza welcome, room-type offer gallery, wayfinding and corridor on arrival, verified address and secretariat contacts, welcome photo after check-in
- [x] Resident: property welcome photo, accommodation gallery, facility cards in the guide (laundry stays an icon), assistant image cards for study room, coffee and navigation
- [x] Source record in `docs/MEDIA_SOURCES.md`
- [x] Verified property address, email and phone overlaid onto persisted demo state without resetting other records

### Verification

- TypeScript `tsc --noEmit` and ESLint on the edited files passed.
- Browser check at 1440×900: management overview shows the logo, the skylight common-space photo and the store metrics (18 / 36 / 44) while KPIs stay in view.
- Browser check at 390×844 and 375×812: applicant welcome photo loads and the next action sits inside the first screen (bottom around 516px on an 812px height). Resident guide photos for study room, social plaza, lounge, coffee, wayfinding and corridor load; the laundry file is not rendered.
- Changing the new-application room type from single to twin switches the preview from `single-room.webp` to `twin-room.webp`.
- The dev overlay reported hydration mismatches caused by inspection attributes (`data-cursor-ref`) and once hit a maximum update depth while that overlay was open. Reloading the resident and guide pages rendered the content and images.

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
- [x] Occupancy timeline (Apartment → Room → Bed), filters, availability search, bed drawer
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

- [x] Mobile-first resident shell with bottom navigation (Home, Requests, Messages, Documents, Profile)
- [x] Home: greeting, apartment/room, contract end, next rent, outstanding actions, announcement, active maintenance, quick actions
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
4. Storage key: `residence-os-ravenna-v4` (reset demo if schema drifts).
5. Update this checklist when features ship.
