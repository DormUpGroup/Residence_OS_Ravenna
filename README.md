# Residence OS — Via Marconi

Frontend-only interactive prototype of **Residence OS** for **Via Marconi — A Student Place** (Ravenna), operated by **Ravimm S.p.A.**

## Quick start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Interfaces

| Route | Audience |
|-------|----------|
| `/` | Demo entry |
| `/manage` | Management workspace |
| `/applicant` | Applicant portal |
| `/resident` | Resident portal |

Use the floating demo role switcher to change Manager / Applicant / Resident, switch IT↔EN, and reset demo data.

## Docs

- `docs/PROTOTYPE.md` — purpose & constraints
- `docs/DESIGN.md` — design system
- `docs/DEMO_DATA.md` — shared mock data
- `docs/PROGRESS.md` — implemented vs remaining
- `docs/DEMO_GUIDE.md` — live demonstration script

## Stack

Next.js App Router · TypeScript · Tailwind CSS · Zustand · Lucide · Sonner · date-fns

**Prototype only** — no backend, database, real auth, or external integrations.
