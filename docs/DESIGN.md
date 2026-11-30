# Residence OS — Design System

## Direction

Inspired by Linear, Attio, Front, and Mews. Professional, compact, information-dense for management; friendly and premium for applicant/resident portals. Visually connected across all three interfaces.

## Color tokens

| Token | Role | Value |
|-------|------|-------|
| `--background` | App canvas | `#FAFAF9` (warm gray) |
| `--surface` | Panels / cards | `#FFFFFF` |
| `--foreground` | Primary text | `#1C1917` |
| `--muted` | Secondary text | `#78716C` |
| `--border` | Subtle borders | `#E7E5E4` |
| `--accent` | Restrained green | `#15803D` |
| `--accent-soft` | Accent wash | `#DCFCE7` |
| `--danger` | Destructive | `#B91C1C` |
| `--warning` | Attention | `#B45309` |

No purple gradients, glassmorphism, or dark-mode-first styling.

Property brand tokens are approximate and used sparingly. They do not replace semantic status colors.

| Token | Role | Value |
|-------|------|-------|
| `--brand-lime` | Thin identity rule only | `#B0C653` |
| `--brand-orange` | Present in the logo and photography | `#E77C37` |
| `--brand-petrol` | Small labels on student portals | `#073E56` |
| `--brand-warm` | Applicant and resident canvas | `#F7F6F2` |
| `--brand-charcoal` | Solid caption bar on the resident photo | `#202421` |

Lime is not used as text on white. Management stays on the neutral canvas. Student portals use the warm canvas, the original logo, and a 3px lime rule on the header.

## Typography

- Primary: **Geist Sans** (via `next/font`)
- Mono: **Geist Mono** for IDs / codes
- Management: compact sizes (13–14px body, 16–18px section titles)
- Portals: slightly larger touch-friendly type, still restrained — no huge hero headings

## Radius & borders

- Small radii: `6px` controls, `8px` panels
- Hairline borders (`1px`) using `--border`
- Minimal shadows — prefer borders over elevation

## Occupancy timeline

Resource scheduler for student housing (multi-month contracts), not a day-grid of colored cells.

- **One engine** (`src/lib/occupancy-timeline.ts`) drives Giorno / Settimana / Mese / Anno via shared geometry: `getVisibleInterval`, `timeToPosition`, `clipIntervalToGeometry`, `getTimelineColumns`.
- **Date-only convention:** stays cover nights from start through end inclusive → visual span `[startOfDay(start), startOfDay(end)+1day)`. Same-day turnover (A ends D, B starts D) both cover day D; morning/afternoon property rules are not modeled.
- **Year view** defaults to an academic window starting in September (configurable “Inizio vista annuale” in filters).
- Booking blocks use muted occupied green (`#E2EDE4` / `#BED4C3` / `#315C39`), amber reserved, dashed pending, patterned out-of-service. Labels adapt to width (full → name → initials → dot). Continuation edges when clipped.
- Upcoming departure is an event marker on the end boundary, not a separate occupancy color.
- Page chrome: title + inline summary + one toolbar (nav, Today, segmented scale, search, filters, Find a bed, overflow). No permanent KPI cards or filter panel.

## Layout patterns

### Management (`/manage`)

- Desktop-first
- Fixed left sidebar navigation
- Main content + optional contextual detail panel
- Dense tables, compact filters, restrained whitespace

### Applicant & Resident portals

- Mobile-first on small screens; desktop widens the content instead of keeping a phone column
- Phone navigation (below `md`, all three interfaces): burger button in the header opens a left sheet with the full menu (`MobileNav`, `src/components/layout/mobile-nav.tsx`); the header shows the current page name. No bottom tab bar
- From `md` up: resident and manage use the left sidebar, applicant the pill row under the header; resident content up to `max-w-5xl`
- Large touch targets on phone (≥44px); unread counts appear in the sheet and as a dot on the burger
- Same accent and surface language as management

## Components

Prefer shared primitives in `src/components/ui`:

- Button, Badge, Card, Separator, Avatar, ScrollArea, DropdownMenu

Avoid cards in hero/demo entry unless they are interactive destinations.

## Motion

Subtle only: fade/slide for panels, soft hover states. No decorative animation noise.

## Iconography

Lucide React only. No emoji as UI icons.

## Property photography

Local files live in `public/images/via-marconi/`. The UI loads the WebP copies through `src/lib/property-media.ts`. Room photos are labeled as a room-type preview, not as a specific numbered apartment. The illustrative laundry file is stored and not displayed.

Management uses a 140×88 identity photo and room thumbnails in drawers. Applicant and resident galleries keep the photograph’s aspect ratio inside a capped frame so the main action stays on screen.

## Language UI

IT default / EN switch — compact control in header and demo switcher.
