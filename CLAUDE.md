# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

Project scope, hard constraints, required reading and stack are defined in AGENTS.md. This file adds only what is not obvious from the code.

## Commands

- `npm run dev` / `npm run build` / `npm start`
- `npm run lint` (ESLint) and `npm run typecheck` (`tsc --noEmit`)
- There is no test runner. Verify with typecheck, `npx eslint <changed files>`, and a browser check for UI changes.
- Use only locally installed tools; do not install or download dependencies without approval.

## Architecture (cross-file)

- One persisted Zustand store, `src/store/use-residence-store.ts`, is the single source of truth for all three portals. Mutations live in the store; pages only select and call actions.
- Seed data: `src/lib/mock/seed.ts` (`createSeedState`, `assertInventoryCounts`). Persisted localStorage state can be stale after seed changes; use "Reset data" (`resetDemoData`) to reload it.
- Dashboard and occupancy numbers are derived from store records (`src/lib/selectors.ts`, `src/lib/occupancy-timeline.ts`). Never hardcode them.
- All UI copy goes through `src/lib/i18n/dictionaries.ts` (`it` default, `en`). Locale is stored in the store.
- "AI" is simulated, rule-based code (`src/lib/simulated-ai.ts`, `src/lib/resident-assistant.ts`). Property photos come from the registry `src/lib/property-media.ts`.
- The floating role switcher lives in `src/components/demo/`.

## Invariants and gotchas

- Inventory is fixed at 18 apartments / 36 rooms / 44 beds (28 single + 8 twin). `assertInventoryCounts` enforces it.
- Zustand selectors must return a stable reference while the state is unchanged. A selector that builds a new object on every read makes React 19 loop with "Maximum update depth exceeded". Example: `getActiveResidentContext` in `src/lib/resident-context.ts` caches by state object.
- The demo "today" is fixed (`DEMO_TODAY` in `src/app/manage/occupancy/page.tsx`). Do not use `new Date()` for occupancy logic.
- Do not name real CRM/PMS/payment vendors. Do not add "demo/prototype/fictional" disclaimers to user-facing copy.
- Avoid purple gradients, glassmorphism, emoji icons and oversized headings (see `docs/DESIGN.md`).

## Working principles

- Keep changes scoped to the request; no unrequested refactors or abstractions.
- Ask for human approval before significant decisions: store schema changes, new dependencies, data deletion, architecture changes.
- Never commit, push, deploy or install dependencies without explicit approval. Never commit secrets.
- After every batch of edits, rebuild (`npm run build`), make sure the local production server is running (`npx next start -p 3100`, restart it after a rebuild), and give the user the link: http://localhost:3100.
- Verify before claiming done, and report failed or skipped checks plainly.
- Explain important decisions, root causes and trade-offs briefly, so the user learns from them.
- Communicate with the user in Russian; write code, comments and technical documentation in English.

## Further detail

Details live in `docs/` (PROTOTYPE, DESIGN, DEMO_DATA, PROGRESS, DEMO_GUIDE, MEDIA_SOURCES); read them by path when relevant. Domain-specific rules belong in path-scoped `.claude/rules/`, and repeatable procedures in skills, if they are needed later.
