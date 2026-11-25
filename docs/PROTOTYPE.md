# Residence OS — Prototype Overview

## Purpose

Interactive frontend-only prototype of **Residence OS**, a student housing management platform. Presented to management of **Via Marconi — A Student Place** in Ravenna, Italy (operated by **Ravimm S.p.A.**).

## Prototype-only constraints

Everything runs in the browser with mock data and shared Zustand state.

**Out of scope:** backend, database, Supabase, real auth, real AI/LLM, real external integrations, production infra, multi-tenant backends.

## Property context

| Metric | Value |
|--------|-------|
| Apartments | 18 |
| Rooms | 36 |
| Beds | 44 |
| Single rooms | 28 |
| Twin rooms | 8 |

- Audience: international students and young professionals
- Existing public site: multilingual WordPress + online application form
- Communication today: email, Instagram
- Secretariat: Mon–Fri 09:00–14:00
- Rent/deposits: bank transfer
- Access: electronic badges + physical keys
- Laundry: Satispay + card terminals
- Cleaning and maintenance services already exist

Do **not** invent named CRM/PMS/accounting/access-control vendors. Operational records are fictional demo data.

## Product structure

One app, three interfaces, one shared store:

1. **Management Workspace** (`/manage`) — Alberto, Marianna, administrative staff
2. **Applicant Portal** (`/applicant`) — people applying for accommodation
3. **Resident Portal** (`/resident`) — current residents

Floating demo role switcher: Manager / Applicant / Resident + reset demo data.

## Tech stack

- Next.js App Router + TypeScript
- Tailwind CSS + shadcn-style UI
- Lucide React
- Zustand + persist (localStorage)
- date-fns, Sonner
- Recharts only where necessary

## Routes

| Route | Role |
|-------|------|
| `/` | Demo entry point |
| `/manage` | Management workspace |
| `/applicant` | Applicant portal |
| `/resident` | Resident portal |

## Language

Italian default. English language switch available.

## Shared state

See `docs/DEMO_DATA.md` for store shape and seed rules.
See `docs/DESIGN.md` for visual system.
See `docs/PROGRESS.md` for implemented vs remaining work.
