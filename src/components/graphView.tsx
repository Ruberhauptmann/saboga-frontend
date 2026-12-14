import { useEffect, useMemo, useRef } from "react";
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

function HoverHighlight({ hover }: { hover: React.RefObject<HoverState> }) {
  const sigma = useSigma();
  const registerEvents = useRegisterEvents();
  const graph = sigma.getGraph();

  useEffect(() => {
    registerEvents({
      enterNode: ({ node }) => {
        hover.current = { node, neighbors: new Set(graph.neighbors(node)) };
        sigma.getContainer().style.cursor = "pointer";
        sigma.refresh();
      },
      leaveNode: () => {
        hover.current = { node: null, neighbors: null };
        sigma.getContainer().style.cursor = "default";
        sigma.refresh();
      },
    });
  }, [registerEvents, graph, sigma, hover]);

  return null;
}

export default function GraphView({ snapshot }: { snapshot: GraphSnapshot }) {
  const hover = useRef<HoverState>({ node: null, neighbors: null });

  return (
    <div className="h-[32rem] w-full rounded-md overflow-hidden border border-base-300">
      <SigmaContainer
        style={{ height: "100%", width: "100%" }}
        options={{
          settings: { minCameraRatio: 0.05, maxCameraRatio: 20 },
          nodeReducer: (node, _data, attrs) => {
            const hovered = hover.current;
            const baseColor = attrs.isBridge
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
        <HoverHighlight hover={hover} />
      </SigmaContainer>
    </div>
  );
}
