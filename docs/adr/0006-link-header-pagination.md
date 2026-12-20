# 6. Pagination driven by RFC 5988 `Link` response headers

Date: 2026-12-14 (retroactive)

## Status

Accepted

## Context

The backend (DRF-style) paginates list endpoints and exposes prev/next
navigation through the `Link` response header instead of embedding
pagination metadata in the body.

## Decision

- List loaders read the `Link` header and parse it with
  `src/functions/parseLinkHeader.tsx`, returning `{ data, links }` from the
  loader.
- Components render pagination controls from `links` and navigate to
  `/browse/<entity>/page/:pageId` URLs; `pageId` is translated to a `page`
  query parameter in the loader.

## Consequences

- Any new list endpoint should follow the same pattern: parse `Link`,
  return `links` alongside `data`, and drive pagination through the URL.
- Filters (name, categories, mechanics, designers, families, year, rank,
  rating, players, playtime, ordering) are whitelisted in
  `BOARDGAME_FILTER_PARAMS` in `apiService.tsx` and read from the query
  string; extend that list when the API gains new filter parameters.
