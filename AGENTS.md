# AGENTS.md — saboga-frontend

Web UI for the saboga boardgame catalog. React 19 + TypeScript SPA built
with Vite, styled with Tailwind v4 + daisyUI, data fetched from the
saboga-api backend through a typed OpenAPI client. Architecture decisions
and their rationale live in [docs/adr/README.md](docs/adr/README.md) — read
those before making changes that deviate from them.

## Commands

- `npm run dev` — Vite dev server (needs the saboga-api stack for data).
- `make dev` — full local stack via docker compose (frontend on
  `saboga.localhost` behind Traefik, expects the external
  `saboga-reverse-proxy` and `saboga-api` networks to exist).
- `npm run build` — `tsc -b && vite build`; this is the type check. Must
  pass before finishing any change.
- `npm run lint` — ESLint; keep clean.

There is no test suite; `build` + `lint` are the verification gates.

## Layout

- `src/main.tsx` — router definition (all routes, with loaders).
- `src/routes/` — one component per route/page.
- `src/components/` — reusable UI (tables, nav, `graphView.tsx` is the
  single Sigma.js graph renderer).
- `src/functions/apiService.tsx` — all route loaders / API calls.
- `src/functions/apiBaseService.tsx` — single `fetchFromApi` helper
  (openapi-fetch, `baseUrl = "/api"`).
- `src/apischema.d.ts` — **generated** by openapi-typescript from the
  saboga-api OpenAPI schema. Never edit by hand; regenerate when the
  backend API changes. (If the generation command is not scripted yet, run
  `npx openapi-typescript <saboga-api>/schema.yml -o src/apischema.d.ts`,
  or fetch the schema from the running API.)
- `src/index.css` — Tailwind v4 + daisyUI setup and the custom `saboga`
  theme. There is no `tailwind.config.js` and none should be added.

## Conventions

- Data fetching: route loaders in `apiService.tsx` → `fetchFromApi` →
  `useLoaderData` in the page component. Components do not call the API
  directly except via `fetchFromApi` for ad-hoc endpoints (see
  `entityNetwork.tsx` for the pattern). No global state or query-cache
  library; navigation re-fetches.
- Loader errors: throw `new Response(message, { status })` so the error
  page renders them.
- Pagination: parse the RFC 5988 `Link` header (`parseLinkHeader`), return
  `{ data, links }`, drive paging through `/browse/<entity>/page/:pageId`
  URLs.
- New API filter params go into the whitelist (`BOARDGAME_FILTER_PARAMS`)
  in `apiService.tsx`.
- Styling: daisyUI component classes + Tailwind utilities; theme colors
  from the `saboga` theme in `index.css`.
- New architectural choices get an ADR in `docs/adr/` (numbered, linked
  from the index) instead of a code comment.

## Deployment

Docker multi-stage build → nginx serving `dist/` with SPA fallback
(`nginx.conf`). Traefik routes `saboga.localhost` and proxies `/api`.
Images are published to GHCR by `.github/workflows/build.yml` on release
publish.
