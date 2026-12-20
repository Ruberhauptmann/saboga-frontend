# 5. Graph visualization with Sigma.js + graphology + ForceAtlas2

Date: 2026-12-14 (retroactive)

## Status

Accepted

## Context

saboga-api precomputes co-occurrence pattern graphs (mechanic, category,
designer, family) and serves snapshots plus per-entity ego graphs and
community details. The UI must render thousands of nodes/edges
interactively (pan/zoom, hover-highlight, community coloring).

## Decision

- Use **Sigma.js 4** (`@react-sigma/core` wrapper) for rendering and
  **graphology** as the in-memory graph model, laid out with
  `graphology-layout-forceatlas2`.
- `src/components/graphView.tsx` is the single reusable renderer: it builds
  a graphology `Graph` from a `GraphSnapshot` (nodes/edges/meta), runs
  ForceAtlas2, colors nodes by community, sizes by degree/weighted degree,
  and highlights hubs (`is_bridge`). It exports the shared
  `GraphNode`/`GraphEdge`/`GraphSnapshot` types.
- `src/components/entityNetwork.tsx` reuses `GraphView` to show an entity's
  ego neighborhood on its detail page.
- `src/components/pathFinder.tsx` implements path-finding between entities
  on the client using the loaded graph data.
- `src/functions/getColors.tsx` provides the color scale;
  `src/functions/imageResolver.tsx` resolves node images for Sigma.

## Consequences

- All graph rendering goes through `GraphView`; new graph surfaces should
  feed it snapshots rather than touching Sigma directly.
- Graph node/edge field names must match what the API stores as opaque
  JSON; keep the local types in `graphView.tsx` in sync with the backend.
