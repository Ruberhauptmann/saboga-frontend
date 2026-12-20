# 7. Deploy as static SPA: Docker + nginx, Traefik routing, GHCR release image

Date: 2026-12-14 (retroactive)

## Status

Accepted

## Context

The frontend is one of several services in a docker-compose-based stack
(saboga-api, Traefik reverse proxy) on a single host.

## Decision

- Production image: multi-stage `Dockerfile` — build with node:20-alpine
  (`npm ci && npm run build`), then copy `dist/` into `nginx:latest`.
- `nginx.conf` serves the static bundle with `try_files $uri /index.html`
  so client-side routing works; nginx does **not** proxy `/api` — Traefik
  routes `saboga.localhost` traffic between frontend and API.
- Local dev: `make dev` runs `frontend-testing/docker-compose.yml`, which
  builds `dev.Dockerfile`, runs Vite on port 5173 with `compose watch` file
  sync, and attaches to the external `saboga-reverse-proxy` and `saboga-api`
  networks (Traefik labels route `saboga.localhost` to it). This assumes
  those external networks already exist (created by the sibling saboga-api
  setup).
- Releases: `.github/workflows/build.yml` builds and pushes
  `ghcr.io/<owner>/saboga-frontend` on GitHub release publish, using
  docker/metadata-action for tags. Dependabot keeps actions updated.

## Consequences

- There is no staging environment; `make dev` against the local
  saboga-api stack is the integration test.
- The app assumes the API is reachable at the relative path `/api` — any
  host change must preserve that path mapping in Traefik.
