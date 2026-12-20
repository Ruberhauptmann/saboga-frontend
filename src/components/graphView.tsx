import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import Graph from "graphology";
import forceAtlas2 from "graphology-layout-forceatlas2";
import {
  SigmaContainer,
  useLoadGraph,
  useRegisterEvents,
  useSigma,
} from "@react-sigma/core";
import type { EdgeDisplayData } from "sigma/types";
import "@react-sigma/core/lib/style.css";
import fetchFromApi from "../functions/apiBaseService";

// Shape of /graphs/{graph_type}/communities/{community_id}/
type CommunityDetail = {
  community: { id: number; size: number; top_labels: string[] };
  entities: GraphNode[];
  games: {
    bgg_id: number;
    name: string;
    bgg_rank: number | null;
    bgg_average_rating: number | null;
    year_published: number | null;
  }[];
};

// Shapes of /graphs/{graph_type}/ — typed locally since the API stores
// nodes/edges/meta as opaque JSON.
export type GraphNode = {
  id: string;
  label: string;
  /** Only on heterogeneous-graph nodes: "game", "mechanics" or "categories". */
  type?: string;
  bgg_id: number;
  community: number | null;
  degree: number;
  weighted_degree: number;
  is_bridge: boolean;
  game_count?: number;
  avg_rating?: number | null;
  avg_rank?: number | null;
  /** Only on heterogeneous-graph game nodes. */
  bgg_rank?: number | null;
  bgg_average_rating?: number | null;
  year_published?: number | null;
  /** Only set on synthesized cluster-map super-nodes. */
  community_id?: number;
};

export type GraphEdge = {
  source: string;
  target: string;
  weight: number;
  lift?: number | null;
};

// Which edge measure drives thickness, opacity and the threshold.
type EdgeMetric = "weight" | "lift";

export type GraphMeta = {
  node_count: number;
  edge_count: number;
  min_edge_weight: number;
  modularity?: number;
  density?: number;
  communities: { id: number; size: number; top_labels: string[] }[];
  hubs: {
    node_id: string;
    label: string;
    community: number | null;
    weighted_degree: number;
    degree: number;
  }[];
};

export type GraphSnapshot = {
  graph_type: string;
  created_at: string;
  updated_at?: string | null;
  nodes: GraphNode[];
  edges: GraphEdge[];
  meta?: GraphMeta;
  /** Only on the heterogeneous graph: node2vec taste-map coordinates. */
  embeddings?: {
    method?: string;
    dimensions?: number;
    coords?: Record<string, [number, number]>;
  } | null;
};

const COMMUNITY_COLORS = [
  "#e41a1c",
  "#377eb8",
  "#4daf4a",
  "#984ea3",
  "#ff7f00",
  "#ffff33",
  "#a65628",
  "#f781bf",
  "#999999",
  "#66c2a5",
];

const BRIDGE_COLOR = "#111111";
const HUB_COLOR = "#f0b400";

const communityColor = (community: number | null): string =>
  community == null
    ? COMMUNITY_COLORS[8]
    : COMMUNITY_COLORS[community % COMMUNITY_COLORS.length];

// Handlers and the reducers (sigma v4 reducers are mount-time options).
type HoverState = { node: string | null; neighbors: Set<string> | null };

// Edge decluttering settings, shared with the edge reducer via a ref.
type EdgeFilter = {
  minWeight: number;
  hoverOnly: boolean;
  metric: EdgeMetric;
};

const metricOf = (attrs: { weight?: unknown; lift?: unknown }, metric: EdgeMetric) =>
  metric === "lift" ? Number(attrs.lift ?? attrs.weight ?? 0) : Number(attrs.weight ?? 0);

// Edge thickness from the metric value: log scale for raw weights,
// linear above 1 for lift (lift ≈ 1 means "no association").
const metricThickness = (value: number, metric: EdgeMetric) =>
  metric === "lift" ? 1 + 2.5 * Math.max(value - 1, 0) : 1 + 1.5 * Math.log2(Math.max(value, 1));

type ViewMode = "clusters" | "network";

function communityMap(snapshot: GraphSnapshot): Map<string, number> {
  const map = new Map<string, number>();
  for (const node of snapshot.nodes) {
    map.set(node.id, node.community ?? -1);
  }
  return map;
}

const topLabels = (snapshot: GraphSnapshot, community: number): string => {
  const entry = snapshot.meta?.communities.find((c) => c.id === community);
  return entry ? entry.top_labels.join(", ") : "";
};

// One super-node per community, sized by its members' total game count,
// with one edge per pair of communities weighted by their aggregated
// cross-links.
function buildClusterSnapshot(snapshot: GraphSnapshot): GraphSnapshot {
  const memberships = communityMap(snapshot);

  const stats = new Map<
    number,
    { games: number; members: number; degree: number; weight: number }
  >();
  for (const node of snapshot.nodes) {
    const key = node.community ?? -1;
    const entry = stats.get(key) ?? { games: 0, members: 0, degree: 0, weight: 0 };
    entry.games += node.game_count ?? 0;
    entry.members += 1;
    stats.set(key, entry);
  }

  const pairWeights = new Map<string, number>();
  for (const edge of snapshot.edges) {
    const source = memberships.get(edge.source) ?? -1;
    const target = memberships.get(edge.target) ?? -1;
    if (source === target) continue;
    const key = source < target ? `${source}:${target}` : `${target}:${source}`;
    pairWeights.set(key, (pairWeights.get(key) ?? 0) + edge.weight);
  }
  for (const [key, weight] of pairWeights) {
    const [source, target] = key.split(":").map(Number);
    stats.get(source)!.degree += 1;
    stats.get(target)!.degree += 1;
    stats.get(source)!.weight += weight;
    stats.get(target)!.weight += weight;
  }

  const nodes: GraphNode[] = [...stats.entries()].map(([id, info]) => ({
    id: `community-${id}`,
    label: topLabels(snapshot, id) || `Community ${id}`,
    bgg_id: id, // unused for clusters; navigation goes through community_id
    community: id,
    degree: info.degree,
    weighted_degree: info.weight,
    is_bridge: false,
    game_count: info.games,
    community_id: id,
  }));
  const edges: GraphEdge[] = [...pairWeights.entries()].map(([key, weight]) => {
    const [source, target] = key.split(":").map(Number);
    return { source: `community-${source}`, target: `community-${target}`, weight };
  });

  return {
    graph_type: snapshot.graph_type,
    created_at: snapshot.created_at,
    nodes,
    edges,
  };
}

// The member-level subgraph of one community.
function buildCommunitySnapshot(
  snapshot: GraphSnapshot,
  community: number,
): GraphSnapshot {
  const nodes = snapshot.nodes.filter((node) => (node.community ?? -1) === community);
  const ids = new Set(nodes.map((node) => node.id));
  const edges = snapshot.edges.filter(
    (edge) => ids.has(edge.source) && ids.has(edge.target),
  );
  return { ...snapshot, nodes, edges, meta: undefined };
}

function buildGraph(snapshot: GraphSnapshot): Graph {
  const graph = new Graph();

  // Deterministic pseudo-random positions, then ForceAtlas2 refines them.
  let seed = 42;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const maxGames = Math.max(1, ...snapshot.nodes.map((n) => n.game_count ?? 0));

  for (const node of snapshot.nodes) {
    const isCluster = node.community_id != null;
    graph.addNode(node.id, {
      label: node.label,
      size: isCluster
        ? 10 + 30 * Math.sqrt((node.game_count ?? 0) / maxGames)
        : 4 + Math.sqrt(node.weighted_degree ?? node.degree ?? 0),
      x: random(),
      y: random(),
      community: node.community,
      isBridge: node.is_bridge,
      bggId: node.bgg_id,
      communityId: node.community_id,
    });
  }

  for (const edge of snapshot.edges) {
    if (graph.hasNode(edge.source) && graph.hasNode(edge.target)) {
      // Thickness is computed per frame in the edge reducer so that the
      // weight/lift switch does not require a graph rebuild.
      graph.addEdge(edge.source, edge.target, { weight: edge.weight });
    }
  }

  if (graph.order > 0) {
    forceAtlas2.assign(graph, {
      iterations: 150,
      settings: forceAtlas2.inferSettings(graph),
    });
  }

  return graph;
}

function LoadGraph({
  viewSnapshot,
  onCommunitySelect,
}: {
  viewSnapshot: GraphSnapshot;
  onCommunitySelect: (community: number) => void;
}) {
  const loadGraph = useLoadGraph();
  const sigma = useSigma();
  const navigate = useNavigate();
  const registerEvents = useRegisterEvents();
  const graph = useMemo(() => buildGraph(viewSnapshot), [viewSnapshot]);

  useEffect(() => {
    loadGraph(graph);
  }, [graph, loadGraph, sigma]);

  useEffect(() => {
    registerEvents({
      clickNode: ({ node }) => {
        const communityId = graph.getNodeAttribute(node, "communityId") as
          | number
          | undefined;
        if (communityId != null) {
          onCommunitySelect(communityId);
          return;
        }
        // Node ids are prefixed with their entity type, which also works
        // for mixed projections like category_mechanic.
        const separator = node.indexOf("-");
        if (separator > 0) {
          navigate(`/${node.slice(0, separator)}/${node.slice(separator + 1)}`);
        }
      },
    });
  }, [registerEvents, graph, navigate, onCommunitySelect]);

  return null;
}

function HoverHighlight({
  hover,
  onHoverChange,
}: {
  hover: React.RefObject<HoverState>;
  onHoverChange: (nodeId: string | null) => void;
}) {
  const sigma = useSigma();
  const registerEvents = useRegisterEvents();
  const graph = sigma.getGraph();

  useEffect(() => {
    registerEvents({
      enterNode: ({ node }) => {
        hover.current = { node, neighbors: new Set(graph.neighbors(node)) };
        sigma.getContainer().style.cursor = "pointer";
        onHoverChange(node);
        sigma.refresh();
      },
      leaveNode: () => {
        hover.current = { node: null, neighbors: null };
        sigma.getContainer().style.cursor = "default";
        onHoverChange(null);
        sigma.refresh();
      },
    });
  }, [registerEvents, graph, sigma, hover, onHoverChange]);

  return null;
}

function RedrawOnChange({ value }: { value: unknown }) {
  const sigma = useSigma();
  useEffect(() => {
    // The instance can be mid-teardown (StrictMode remounts, container
    // key switches); refreshing a killed instance would throw.
    if (!sigma) return;
    try {
      sigma.refresh();
    } catch {
      // instance replaced — the new one renders anyway
    }
  }, [sigma, value]);
  return null;
}

function HoverCard({
  snapshot,
  nodeId,
  hubIds,
}: {
  snapshot: GraphSnapshot;
  nodeId: string;
  hubIds: Set<string>;
}) {
  const node = snapshot.nodes.find((entry) => entry.id === nodeId);
  if (!node) return null;

  // Strongest co-occurrences of the hovered node, using the edge weights.
  const connections = snapshot.edges
    .filter((edge) => edge.source === nodeId || edge.target === nodeId)
    .map((edge) => ({
      weight: edge.weight,
      other: edge.source === nodeId ? edge.target : edge.source,
    }))
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 5);
  const labels = new Map(snapshot.nodes.map((entry) => [entry.id, entry.label]));

  return (
    <div className="absolute top-2 left-2 z-10 pointer-events-none bg-base-100/95 rounded-md shadow p-3 text-xs space-y-1 max-w-64">
      <p className="font-semibold text-sm">
        {node.label}
        {hubIds.has(node.id) && (
          <span className="badge badge-warning badge-xs ml-1">hub</span>
        )}
        {node.is_bridge && (
          <span className="badge badge-neutral badge-xs ml-1">bridge</span>
        )}
      </p>
      <p>
        Community {node.community ?? "—"} · {node.degree} neighbours · weight{" "}
        {node.weighted_degree}
      </p>
      {node.game_count != null && <p>{node.game_count} games in catalog</p>}
      {node.avg_rating != null && <p>Avg rating {node.avg_rating.toFixed(2)}</p>}
      {node.avg_rank != null && <p>Avg rank {node.avg_rank.toFixed(1)}</p>}
      {connections.length > 0 && (
        <div className="pt-1 border-t border-base-300">
          <p className="opacity-70">Most shared games:</p>
          {connections.map((connection) => (
            <p key={connection.other}>
              {connection.weight}× {labels.get(connection.other)}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

export default function GraphView({
  snapshot,
  initialView = "clusters",
  initialHoverOnly = true,
}: {
  snapshot: GraphSnapshot;
  initialView?: ViewMode;
  initialHoverOnly?: boolean;
}) {
  const hover = useRef<HoverState>({ node: null, neighbors: null });
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [view, setView] = useState<ViewMode>(initialView);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [communityDetail, setCommunityDetail] = useState<CommunityDetail | null>(
    null,
  );
  const globalHubIds = useMemo(
    () => new Set(snapshot.meta?.hubs.map((hub) => hub.node_id) ?? []),
    [snapshot],
  );

  // Best-ranked games of an expanded community, resolved live by the API.
  useEffect(() => {
    if (view !== "clusters" || expanded == null) {
      setCommunityDetail(null);
      return;
    }
    let cancelled = false;
    setCommunityDetail(null);
    fetchFromApi("/graphs/{graph_type}/communities/{community_id}", {
      params: {
        path: { graph_type: snapshot.graph_type, community_id: expanded },
      },
    })
      .then(({ data }) => {
        if (!cancelled) setCommunityDetail(data as CommunityDetail);
      })
      .catch(() => {
        // No games resolvable for this community — leave the panel empty.
      });
    return () => {
      cancelled = true;
    };
  }, [view, expanded, snapshot.graph_type]);

  const viewSnapshot = useMemo(() => {
    if (view === "network") return snapshot;
    if (expanded != null) return buildCommunitySnapshot(snapshot, expanded);
    return buildClusterSnapshot(snapshot);
  }, [snapshot, view, expanded]);

  const memberships = useMemo(() => communityMap(snapshot), [snapshot]);
  const viewHubIds = useMemo(() => {
    if (view === "clusters" && expanded == null) return new Set<string>();
    if (view === "network") return globalHubIds;
    return new Set(
      (snapshot.meta?.hubs ?? [])
        .filter((hub) => memberships.get(hub.node_id) === expanded)
        .map((hub) => hub.node_id),
    );
  }, [view, expanded, globalHubIds, memberships, snapshot.meta]);

  const [metric, setMetric] = useState<EdgeMetric>("weight");
  const metricValues = viewSnapshot.edges.map((edge) =>
    metricOf(
      { weight: edge.weight, lift: edge.lift },
      metric,
    ),
  );
  const minEdge = metricValues.length > 0 ? Math.min(...metricValues) : 0;
  const maxEdge = metricValues.length > 0 ? Math.max(...metricValues) : 0;
  const liftAvailable = viewSnapshot.edges.some(
    (edge) => edge.lift != null && edge.lift > 0,
  );

  const [threshold, setThreshold] = useState(minEdge);
  const [hoverOnly, setHoverOnly] = useState(initialHoverOnly);
  useEffect(() => {
    setThreshold(minEdge);
  }, [minEdge]);

  const edgeFilter = useRef<EdgeFilter>({
    minWeight: threshold,
    hoverOnly,
    metric,
  });
  edgeFilter.current = { minWeight: threshold, hoverOnly, metric };
  const edgeWeightRange = useRef({ min: minEdge, max: maxEdge });
  edgeWeightRange.current = { min: minEdge, max: maxEdge };

  const visibleEdges = metricValues.filter((value) => value >= threshold).length;

  // The reducers below are mount-time sigma options: they must read all
  // changing values through refs, and the options object itself must be
  // stable across renders — a fresh object (with fresh closures) makes
  // SigmaContainer tear down and recreate the WebGL instance on every
  // render, which crashes child effects that call sigma.refresh().
  const hubIdsRef = useRef<Set<string>>(viewHubIds);
  hubIdsRef.current = viewHubIds;

  const sigmaOptions = useMemo(
    () => ({
      settings: { minCameraRatio: 0.05, maxCameraRatio: 20 },
      nodeReducer: (node: string, _data: unknown, attrs: { isBridge?: boolean; community?: number | null }) => {
        const hovered = hover.current;
        // Hubs override their community color so they stand out.
        const baseColor = hubIdsRef.current.has(node)
          ? HUB_COLOR
          : attrs.isBridge
            ? BRIDGE_COLOR
            : communityColor(attrs.community ?? null);

        if (!hovered.node) return { color: baseColor };
        if (node === hovered.node || hovered.neighbors?.has(node)) {
          return { color: baseColor };
        }
        return { color: "#eee", label: "" };
      },
      edgeReducer: (
        edge: string,
        data: EdgeDisplayData,
        attrs: { weight?: number; lift?: number | null },
        _state: unknown,
        _graphState: unknown,
        graph: Graph,
      ) => {
        const hovered = hover.current;
        const filter = edgeFilter.current;
        const metricValue = metricOf(attrs, filter.metric);

        const [source, target] = graph.extremities(edge);
        const connectedToHover =
          hovered.node != null &&
          (source === hovered.node ||
            target === hovered.node ||
            hovered.neighbors!.has(source) ||
            hovered.neighbors!.has(target));

        // Opacity scales with the metric so strong relationships stand
        // out in dense graphs. No hover boost: in hover-only mode every
        // visible edge is connected to the hovered node, so a floor
        // there would flatten the gradient.
        const weightRange = edgeWeightRange.current;
        const t =
          weightRange.max > weightRange.min
            ? (metricValue - weightRange.min) /
              (weightRange.max - weightRange.min)
            : 1;
        const baseOpacity =
          0.2 + 0.8 * Math.sqrt(Math.min(Math.max(t, 0), 1));

        const visible = (edgeData: EdgeDisplayData, opacity: number) => ({
          ...edgeData,
          visibility: "visible" as const,
          opacity,
          size: metricThickness(metricValue, filter.metric),
        });
        const hide = (edgeData: EdgeDisplayData) => ({
          ...edgeData,
          visibility: "hidden" as const,
        });

        // Metric threshold always applies.
        if (metricValue < filter.minWeight) {
          return hide(data);
        }
        // Hover-only mode hides everything not in the hovered
        // neighborhood.
        if (filter.hoverOnly) {
          return connectedToHover ? visible(data, baseOpacity) : hide(data);
        }
        if (!hovered.node) {
          return visible({ ...data, color: "#ccc" }, baseOpacity);
        }
        return connectedToHover ? visible(data, baseOpacity) : hide(data);
      },
    }),
    [],
  );

  const viewKey = view === "clusters" && expanded == null ? "clusters" : `community-${expanded ?? "network"}`;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <div className="join">
          {(["clusters", "network"] as ViewMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              className={`join-item btn btn-xs ${view === mode ? "btn-primary" : "btn-outline"}`}
              onClick={() => {
                setView(mode);
                setExpanded(null);
              }}
            >
              {mode === "clusters" ? "Cluster map" : "Full network"}
            </button>
          ))}
        </div>
        {view === "clusters" && expanded != null && (
          <>
            <button
              type="button"
              className="btn btn-xs btn-ghost"
              onClick={() => setExpanded(null)}
            >
              ← All communities
            </button>
            <span className="text-sm opacity-70">
              {topLabels(snapshot, expanded) || `Community ${expanded}`}
            </span>
          </>
        )}
      </div>

      {viewSnapshot.edges.length > 0 && (
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <div className="join" title={liftAvailable ? undefined : "This graph has no lift values"}>
            {(["weight", "lift"] as EdgeMetric[]).map((option) => (
              <button
                key={option}
                type="button"
                disabled={option === "lift" && !liftAvailable}
                className={`join-item btn btn-xs capitalize ${
                  metric === option ? "btn-primary" : "btn-outline"
                }`}
                onClick={() => setMetric(option)}
              >
                {option}
              </button>
            ))}
          </div>
          <label className="label cursor-pointer justify-start gap-2 py-0">
            <input
              type="checkbox"
              className="checkbox checkbox-sm"
              checked={hoverOnly}
              onChange={(event) => setHoverOnly(event.target.checked)}
            />
            <span className="label-text">Edges only on hover</span>
          </label>
          <label className="flex items-center gap-2">
            <span className="whitespace-nowrap">
              {metric === "lift" ? "Min lift" : "Min shared games"}
            </span>
            <input
              type="range"
              min={minEdge}
              max={maxEdge}
              step={metric === "lift" ? 0.1 : 1}
              value={threshold}
              onChange={(event) => setThreshold(Number(event.target.value))}
              className="range range-xs range-primary w-48"
            />
            <span className="w-10 text-right">{threshold}</span>
          </label>
          <span className="opacity-70">
            {visibleEdges} / {viewSnapshot.edges.length} edges
          </span>
        </div>
      )}

      <div
        className={`gap-4 ${communityDetail ? "grid lg:grid-cols-3" : ""}`}
      >
        <div
          className={`relative h-[32rem] rounded-md overflow-hidden border border-base-300 ${
            communityDetail ? "lg:col-span-2" : ""
          }`}
        >
        {hoveredNode && (
          <HoverCard
            snapshot={viewSnapshot}
            nodeId={hoveredNode}
            hubIds={viewHubIds}
          />
        )}
        <SigmaContainer
          key={viewKey}
          style={{ height: "100%", width: "100%" }}
          options={sigmaOptions}
        >
          <LoadGraph
            viewSnapshot={viewSnapshot}
            onCommunitySelect={setExpanded}
          />
          <HoverHighlight hover={hover} onHoverChange={setHoveredNode} />
          <RedrawOnChange value={`${threshold}-${hoverOnly}-${metric}`} />
        </SigmaContainer>
        </div>

        {communityDetail && (
          <div className="bg-base-200 rounded-md p-4 max-h-[32rem] overflow-y-auto">
            <h3 className="text-sm font-semibold mb-2">
              Best games in this community
            </h3>
            {communityDetail.games.length === 0 ? (
              <p className="text-sm opacity-70">No games found.</p>
            ) : (
              <ol className="space-y-1 text-sm">
                {communityDetail.games.map((game) => (
                  <li key={game.bgg_id} className="flex justify-between gap-2">
                    <Link
                      to={`/boardgame/${game.bgg_id}`}
                      className="link truncate"
                    >
                      {game.name}
                    </Link>
                    <span className="opacity-70 whitespace-nowrap">
                      {game.bgg_average_rating != null
                        ? `★ ${game.bgg_average_rating.toFixed(2)}`
                        : ""}
                      {game.year_published != null ? ` · ${game.year_published}` : ""}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}
      </div>

      <p className="text-xs opacity-60">
        {view === "clusters" && expanded == null
          ? "Each node is a community, sized by its games; click to expand it."
          : "Gold nodes are hubs (most connected), black nodes connect otherwise separate clusters (bridges), other colors are communities. Click a node to open its page."}
      </p>
    </div>
  );
}
