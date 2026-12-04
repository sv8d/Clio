# CLIO — Design System

Knowledge, organized. A light neo-classical academic workspace for administrators, faculty, and students.

## Principles

- Calm, editorial, and institutional. Paper-like surfaces, hairline rules, serif headings, quiet sans-serif UI text.
- Information first: real data, dense but breathable tables, generous margins, no decorative noise.
- One system everywhere: shell, dashboards, forms, tables, overlays, and print share the same primitives.
- No gradients, no glass, no dark mode, no emoji, no colored side bars on cards.

## Color

| Token | Value | Use |
| --- | --- | --- |
| limestone | `#F5F3EE` | App canvas |
| parchment | `#E6E0D5` | Inset surfaces, muted fills |
| white | `#FFFFFF` | Cards, topbar, sidebar |
| charcoal | `#252724` | Primary text, primary buttons |
| stone | `#77766D` | Secondary text, icons |
| bronze | `#A68C67` | Accent, active nav, rules |
| sage | `#DDE5DD` | Present / positive |
| clay | `#E9DFD7` | Warm neutral |
| sand | `#E8E4D9` | Neutral badges |
| mist | `#DCE3E8` | Informational badges |

Status tones: sage (present), ochre (late), terracotta (absent / destructive), mist (excused / info), bronze (admin), sand (neutral).

## Typography

- Display: **DM Serif Display** — page titles, card titles, large metrics.
- UI: **Manrope** — labels, body, table cells, controls.
- Avoid uppercase kicker/eyebrow lines above headings. Section labels in nav use small uppercase tracking; headings do not.

## Shape and elevation

- Radius 8–12px; 6px for small controls and badges, full for avatars.
- Borders: 1px `#DDD8CD`, hairline shadows only on raised overlays.
- Cards are white on limestone; no gradient fills, no glow, no blur.

## Components

Located in `frontend/src/components/ui/`:

- `Button` — primary (charcoal), secondary (outline), ghost, danger; sizes sm/md; loading and disabled states.
- `Form` — `Field`, `TextInput`, `Select`, `Textarea`, `SearchInput`, `Checkbox`, `Toggle`; consistent labels, hints, errors.
- `Display` — `Badge`, `StatusBadge`, `Avatar`, `ProgressBar`, `EmptyState`, `Stat`, `Metric`.
- `Overlay` — `Modal`, `ConfirmDialog`, `Drawer`; portal-based, Escape-to-close, backdrop, scroll lock.
- `Table` — `Table`, `Th`, `Td`, `TableEmpty`; uppercase tracked headers, hairline row rules, consistent cell padding.
- `Brand` — `ClioMonogram`, `ClioWordmark`, architectural login motif.

Shared CSS classes in `index.css`: `surface`, `btn-*`, `field*`, `table*`, `badge-*`, `skeleton`, `divider-dot`, plus print and reduced-motion blocks.

## Layout and responsiveness

- Desktop shell: 248px sidebar (76px collapsed) + topbar + scrollable main, max content width 1440px.
- Sidebar is hidden below `lg`; a hamburger opens a 280px drawer with the same navigation.
- Collapse toggle sits on the sidebar seam as a 24px circular control.
- Grids collapse from 4 → 2 → 1 columns; data tables scroll horizontally on small screens.
- Page padding: `px-5 py-7` mobile, `px-8 py-9` desktop.

## Motion

- Framer-motion page fade/slide (200ms) and sidebar width transition (240ms), ease `[0.22, 1, 0.36, 1]`.
- Overlay fade + scale (160–240ms). All motion is disabled under `prefers-reduced-motion`.

## Accessibility

- Visible focus rings on all controls, semantic landmarks, labelled inputs, `aria-label` on icon buttons, `aria-expanded` on disclosures.
- Status conveyed by text as well as color; contrast kept at charcoal/stone on light surfaces.

## Print

- `@media print` resets canvas to white, hides `.no-print`, reveals `.print-only`, A4 with 20mm margins, hairline borders. Used by study-load and laboratory timetable exports.

## Anti-patterns (do not reintroduce)

- Dark slate/blue/purple palettes, gradients, glassmorphism, glow, emoji icons.
- Uppercase tracked eyebrow above a heading, artificial before/after comparisons, one-sided color bars on rounded cards.
- Mock or hard-coded statistics; every metric derives from API data.
