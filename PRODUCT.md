# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Management (Alberto, Marianna, administrative staff)** at Via Marconi — A Student Place, Ravenna, operated by Ravimm S.p.A. They run the residence from the secretariat (Mon–Fri 09:00–14:00): inbound inquiries, applications, contracts and documents, rent and deposit checks, maintenance, announcements, occupancy.
- **Applicants**: international students and young professionals applying for a bed, usually from their phone, often in a second language.
- **Residents**: people living in the building who need their contract, rent, maintenance requests, messages and house information, mostly on a phone.
- The audience of the current build is the Via Marconi / Ravimm management, who decide whether real development starts (presentation on 2026-12-01).

## Product Purpose

Residence OS replaces the scattered tools in use today (a multilingual WordPress site with an online application form, email, Instagram, manual follow-up) with one connected workspace for management, applicants and residents. Success of the current prototype: management sees the whole lifecycle — inquiry, offer, documents, deposit, contract, check-in, resident life — move through one shared record, and decides to fund real development.

## Positioning

One shared record behind three interfaces: what staff do in the Management Workspace is what the applicant and the resident see in their own portals, in real time, in Italian or English.

## Operating Context

- Property: 18 apartments, 36 rooms, 44 beds (28 single rooms, 8 twin rooms).
- Rent and deposits are paid by bank transfer and verified manually by staff.
- Access uses electronic badges and physical keys; laundry is paid with Satispay or card terminals.
- Cleaning and maintenance services already exist.
- Communication today: email and Instagram; existing public site is multilingual WordPress with an online application form.

## Capabilities and Constraints

- Current build is a frontend-only prototype: mock data, one persisted Zustand store (localStorage), no backend, database, real authentication, real AI, or real external integrations. "AI" is simulated, rule-based code.
- Three routes: `/manage`, `/applicant`, `/resident`, plus an entry screen at `/` and a floating role switcher for the walkthrough.
- Fixed inventory: 18 apartments / 36 rooms / 44 beds; occupancy and dashboard numbers are derived from records, never hardcoded.
- Demo "today" is fixed at 2026-12-01 through one demo clock.
- No real CRM, PMS, accounting or access-control vendors may be named; no "demo / prototype / fictional" disclaimers in user-facing copy.
- Italian is the default language; English is a full second language (each language fully in its own language, no mixing).
- Open: production architecture, authentication model and which real systems (website form, email, payments, access control) will be integrated are undecided.

## Brand Commitments

Confirmed as binding by the product owner:

- The Via Marconi — A Student Place logo and the real photographs of the building (`public/images/via-marconi/`, sources in `docs/MEDIA_SOURCES.md`).
- Full Italian-default plus complete English bilingualism.
- The brand colors and fonts of astudentplace.com. Open: the exact site fonts and palette are not yet captured in the project; the current brand tokens in `src/app/globals.css` (`--brand-lime`, `--brand-orange`, `--brand-petrol`, `--brand-warm`, `--brand-charcoal`) are approximations and the interface uses Geist. Reconcile with the site before changing either.

Existing project rules that remain in force: no purple gradients, no glassmorphism, no emoji icons, no oversized headings (see `docs/DESIGN.md`).

## Evidence on Hand

- Real building photography and the logo, with sources recorded in `docs/MEDIA_SOURCES.md`.
- Seed records for 18 apartments, 36 rooms, 44 beds and fictional people (`src/lib/mock/seed.ts`, described in `docs/DEMO_DATA.md`); walkthrough scripts in `docs/DEMO_GUIDE.md`.
- No real customer testimonials, usage data, benchmarks, pricing or contracts. Future work must not fabricate any.

## Product Principles

1. One shared record: every screen reads the same data, so staff actions show up for applicants and residents immediately.
2. Management is dense and fast; the student portals are calmer and phone-first.
3. Each language is complete in itself; never show Italian inside English or the reverse.
4. Numbers come from records, not from copy.
5. Show the real building: photography and the logo carry the brand more than decoration.
