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

## Typography

- Primary: **Geist Sans** (via `next/font`)
- Mono: **Geist Mono** for IDs / codes
- Management: compact sizes (13–14px body, 16–18px section titles)
- Portals: slightly larger touch-friendly type, still restrained — no huge hero headings

## Radius & borders

- Small radii: `6px` controls, `8px` panels
- Hairline borders (`1px`) using `--border`
- Minimal shadows — prefer borders over elevation

## Layout patterns

### Management (`/manage`)

- Desktop-first
- Fixed left sidebar navigation
- Main content + optional contextual detail panel
- Dense tables, compact filters, restrained whitespace

### Applicant & Resident portals

- Mobile-first
- Clear top/bottom navigation
- Large touch targets (≥44px)
- Same accent and surface language as management

## Components

Prefer shared primitives in `src/components/ui`:

- Button, Badge, Card, Separator, Avatar, ScrollArea, DropdownMenu

Avoid cards in hero/demo entry unless they are interactive destinations.

## Motion

Subtle only: fade/slide for panels, soft hover states. No decorative animation noise.

## Iconography

Lucide React only. No emoji as UI icons.

## Language UI

IT default / EN switch — compact control in header and demo switcher.
