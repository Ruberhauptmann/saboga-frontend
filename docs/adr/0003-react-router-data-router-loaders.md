# 3. React Router v7 data router with route loaders, no global state library

Date: 2026-12-14 (retroactive)

## Status

Accepted

## Context

Almost every view is a function of the URL + one or two API responses.
Pages must be able to fetch before rendering and handle errors uniformly.

## Decision

- Use `createBrowserRouter` / `RouterProvider` from react-router-dom v7 in
  `src/main.tsx`, with `BaseLayout` as the single root layout and
  `routes/errors.tsx` as the root `errorElement`.
- Every data page gets its data from a **route loader** defined in
  `src/functions/apiService.tsx` (e.g. `boardgameListLoader`,
  `graphLoader`, `search`). Loaders call the API, parse response metadata
  (pagination links), and return plain objects; components read them with
  `useLoaderData`.
- Loader failures throw a `Response(message, { status })`, which the error
  page renders.
- No Redux, Zustand, or React Query: server data is not cached client-side;
  navigation re-fetches.

## Conventions

- Routes: `/browse/<entity>/` (list), `/browse/<entity>/page/:pageId`,
  `/<entity>/:id` (detail), plus `/search`, `/graphs`, `/graphs/:graphType`,
  and `/import` (BGG ranks upload page).
- Route components live in `src/routes/`, reusable pieces in
  `src/components/`, and shared helpers in `src/functions/`.
- New data-driven pages follow the same pattern: add a loader to
  `apiService.tsx`, wire it in `main.tsx`, and let the component consume
  `useLoaderData`.

## Consequences

- Adding a page is mechanical: loader + route entry + route component.
- Client-side caching/deduplication across pages does not exist; if it
  becomes a pain point, that is a new ADR, not an ad-hoc fetch in a
  component.
