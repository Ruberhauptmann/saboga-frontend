# 4. Typed API client via openapi-fetch + generated OpenAPI schema

Date: 2026-12-14 (retroactive)

## Status

Accepted

## Context

The frontend mirrors the saboga-api REST API, which serves an OpenAPI
schema. Hand-written fetch wrappers drift from the backend contract.

## Decision

- `src/apischema.d.ts` is **generated** by `openapi-typescript` from the
  backend OpenAPI schema and must not be edited by hand (header says so).
  When the API changes, regenerate it rather than patching types.
- `src/functions/apiBaseService.tsx` creates a single `openapi-fetch`
  client with `baseUrl = "/api"` (the `/api` prefix is added by the reverse
  proxy, not by the app) and exports one `fetchFromApi(path, options)`
  helper. Errors are normalized by `handleError`, which throws
  `new Response(message, { status })` so React Router's error boundary
  renders them.
- `src/functions/apiService.tsx` holds the named loaders that call
  `fetchFromApi` with typed paths from `apischema.d.ts`.
- A few shapes not yet in the schema (graph node/edge JSON stored opaquely
  by the API) are typed locally where they are used, e.g. in
  `src/components/graphView.tsx`.

## Consequences

- All API access goes through `fetchFromApi`; components must not call
  `fetch`/`openapi-fetch` directly (the graph components currently use
  `fetchFromApi` for ad-hoc community/ego endpoints — that is the allowed
  pattern).
- Type safety is only as fresh as `apischema.d.ts`; regenerate after any
  backend API change before building.
