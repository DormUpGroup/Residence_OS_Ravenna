<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Residence OS — Agent Context

Before writing code, always:

1. Read `docs/PROTOTYPE.md`, `docs/DESIGN.md`, `docs/DEMO_DATA.md`, and `docs/PROGRESS.md`.
2. Inspect existing code under `src/` and reuse shared components, store, and i18n.
3. Keep this a **frontend-only prototype** with mock data and Zustand + localStorage.
4. Update `docs/PROGRESS.md` after completing work.

## Hard constraints

Do **not** build: backend services, databases, Supabase, real auth, real AI/LLM, real external integrations, production infra, or multi-tenant backends.

## Interfaces

- `/manage` — Management Workspace
- `/applicant` — Applicant Portal
- `/resident` — Resident Portal
- `/` — Demo entry
- Shared floating demo role switcher across all interfaces

## Stack

Next.js App Router, TypeScript, Tailwind CSS, shadcn-style UI, Lucide, Zustand persist, date-fns, Sonner, Recharts only when needed.

Italian is the default UI language; English switch is required.
