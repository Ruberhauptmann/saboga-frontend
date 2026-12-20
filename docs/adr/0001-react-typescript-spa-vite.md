# 1. React 19 + TypeScript SPA built with Vite

Date: 2026-12-14 (retroactive)

## Status

Accepted

## Context

saboga-frontend is the web UI for the saboga boardgame catalog. The backend
(saboga-api) exposes a read-mostly JSON REST API. The frontend needs routing,
typed API calls, and rich interactive views (tables, graphs) with no SEO or
server-rendering requirement — saboga.localhost is a private browsing tool.

## Decision

Build a single-page application with React 19 and TypeScript (~5.7), bundled
by Vite 6 (`@vitejs/plugin-react` + `@tailwindcss/vite`).

Consequences of this choice:

- No SSR/SSG framework (Next.js, Remix, etc.): the app is a pure SPA served
  as static files; `index.html` is the only entry point.
- `npm run build` = `tsc -b && vite build`: TypeScript type-checking is part
  of the build, so type errors fail the build.
- No test runner is configured; verification is `tsc` + ESLint.
- ESLint 9 flat config with `typescript-eslint`, `react-hooks`, and
  `react-refresh` plugins (see `eslint.config.js`).

## Consequences

- Simple mental model and tiny deploy artifact (static files in `dist/`).
- Anything requiring server rendering or API middleware must be handled by
  nginx/Traefik in front of the SPA, not by the app.
- State management stays at the React Router loader + component `useState`
  level; there is no Redux/Zustand/React Query layer (see ADR 3).
