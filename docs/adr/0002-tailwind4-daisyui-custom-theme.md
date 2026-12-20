# 2. Tailwind CSS v4 with daisyUI and a custom "saboga" theme

Date: 2026-12-14 (retroactive)

## Status

Accepted

## Context

The UI needs a consistent component look (navbars, tables, cards, badges)
without hand-rolling a design system, and a distinct visual identity.

## Decision

Use Tailwind CSS v4 via the `@tailwindcss/vite` plugin, configured entirely
in CSS (`src/index.css`):

- `@import "tailwindcss"` plus a `@custom-variant dark` for class-based dark
  mode (`.dark`).
- daisyUI 5 loaded as a CSS `@plugin`, with a custom theme `saboga` defined
  inline via `@plugin "daisyui/theme"` (oklch colors, default light scheme).

No `tailwind.config.js` exists and none should be added — v4 is CSS-first.

## Consequences

- All theming changes happen in `src/index.css`; prefer daisyUI component
  classes (`btn`, `table`, `badge`, …) over custom CSS for new UI.
- The `@source` directive for `react-tailwindcss-datepicker` exists in
  `index.css`; if that dependency is removed, remove the directive too.
