import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Graph from "graphology";
import forceAtlas2 from "graphology-layout-forceatlas2";
import {
  SigmaContainer,
  useLoadGraph,
  useRegisterEvents,
  useSigma,
} from "@react-sigma/core";
import "@react-sigma/core/lib/style.css";

// Shapes of /graphs/{graph_type}/ — typed locally since the API stores
// nodes/edges/meta as opaque JSON.
export type GraphNode = {
  id: string;
  label: string;
  bgg_id: number;
  community: number | null;
  degree: number;
  weighted_degree: number;
  is_bridge: boolean;
  game_count?: number;
  avg_rating?: number | null;
  avg_rank?: number | null;
};

export type GraphEdge = {
  source: string;
  target: string;
  weight: number;
};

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

// Currently hovered node and its neighbours, shared between the event
// handlers and the reducers (sigma v4 reducers are mount-time options).
type HoverState = { node: string | null; neighbors: Set<string> | null };

function buildGraph(snapshot: GraphSnapshot): Graph {
  const graph = new Graph();

  // Deterministic pseudo-random positions, then ForceAtlas2 refines them.
  let seed = 42;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (const node of snapshot.nodes) {
    graph.addNode(node.id, {
      label: node.label,
      size: 4 + Math.sqrt(node.weighted_degree ?? node.degree ?? 0),
      x: random(),
      y: random(),
      community: node.community,
      isBridge: node.is_bridge,
      bggId: node.bgg_id,
    });
  }

  for (const edge of snapshot.edges) {
    if (graph.hasNode(edge.source) && graph.hasNode(edge.target)) {
      graph.addEdge(edge.source, edge.target, {
        size: 1 + Math.log2(edge.weight),
        weight: edge.weight,
      });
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

function LoadGraph({ snapshot }: { snapshot: GraphSnapshot }) {
  const loadGraph = useLoadGraph();
  const sigma = useSigma();
  const navigate = useNavigate();
  const registerEvents = useRegisterEvents();
  const graph = useMemo(() => buildGraph(snapshot), [snapshot]);

  useEffect(() => {
    loadGraph(graph);
  }, [graph, loadGraph, sigma]);

  useEffect(() => {
    registerEvents({
      clickNode: ({ node }) => {
        const bggId = graph.getNodeAttribute(node, "bggId") as
          | number
          | undefined;
        if (bggId != null) {
          navigate(`/${snapshot.graph_type}/${bggId}`);
        }
      },
    });
  }, [registerEvents, graph, navigate, snapshot.graph_type]);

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
      other:
        edge.source === nodeId
          ? edge.target
          : edge.source,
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
      {node.avg_rating != null && (
        <p>Avg rating {node.avg_rating.toFixed(2)}</p>
      )}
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

export default function GraphView({ snapshot }: { snapshot: GraphSnapshot }) {
  const hover = useRef<HoverState>({ node: null, neighbors: null });
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const hubIds = useMemo(
    () => new Set(snapshot.meta?.hubs.map((hub) => hub.node_id) ?? []),
    [snapshot],
  );

  return (
    <div className="relative h-[32rem] w-full rounded-md overflow-hidden border border-base-300">
      {hoveredNode && (
        <HoverCard snapshot={snapshot} nodeId={hoveredNode} hubIds={hubIds} />
      )}
      <SigmaContainer
        style={{ height: "100%", width: "100%" }}
        options={{
          settings: { minCameraRatio: 0.05, maxCameraRatio: 20 },
          nodeReducer: (node, _data, attrs) => {
            const hovered = hover.current;
            // Hubs override their community color so they stand out.
            const baseColor = hubIds.has(node)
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
          edgeReducer: (edge, data, _attrs, _state, _graphState, graph) => {
            const hovered = hover.current;
            if (!hovered.node) return { ...data, color: "#ccc" };

            const [source, target] = graph.extremities(edge);
            const connected =
              source === hovered.node ||
              target === hovered.node ||
              hovered.neighbors?.has(source) ||
              hovered.neighbors?.has(target);
            return connected ? data : { ...data, hidden: true };
          },
        }}
      >
        <LoadGraph snapshot={snapshot} />
        <HoverHighlight hover={hover} onHoverChange={setHoveredNode} />
      </SigmaContainer>
    </div>
  );
}
