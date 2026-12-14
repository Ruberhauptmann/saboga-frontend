import { useEffect, useState } from "react";
import type { components } from "../apischema";
import fetchFromApi from "../functions/apiBaseService";
import GraphView, {
  type GraphNode,
  type GraphEdge,
  type GraphSnapshot,
} from "./graphView";

type EgoGraph = {
  center: string;
  nodes: components["schemas"]["GraphNode"][];
  edges: components["schemas"]["GraphEdge"][];
};

const GRAPH_TYPES = ["mechanic", "category", "designer", "family"];

/**
 * The stored co-occurrence neighborhood of one entity, shown on its
 * detail page. Renders nothing when no graph has been built.
 */
export default function EntityNetwork({
  graphType,
  bggId,
}: {
  graphType: string;
  bggId: number;
}) {
  const [ego, setEgo] = useState<EgoGraph | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!GRAPH_TYPES.includes(graphType)) return;
    let cancelled = false;
    setEgo(null);
    setFailed(false);
    fetchFromApi("/graphs/{graph_type}/ego", {
      params: {
        path: { graph_type: graphType },
        query: { bgg_id: bggId, depth: "1" },
      },
    })
      .then(({ data }) => {
        if (!cancelled) setEgo(data as EgoGraph);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [graphType, bggId]);

  if (!GRAPH_TYPES.includes(graphType) || failed) return null;
  if (!ego) {
    return (
      <span className="loading loading-dots loading-md text-primary"></span>
    );
  }
  if (ego.nodes.length === 0) return null;

  const snapshot: GraphSnapshot = {
    graph_type: graphType,
    created_at: new Date().toISOString(),
    nodes: ego.nodes as GraphNode[],
    edges: ego.edges as GraphEdge[],
    meta: undefined,
  };

  return (
    <div className="space-y-2">
      <h2 className="text-xl capitalize">{graphType} network</h2>
      <p className="text-xs opacity-60">
        Entities that co-occur with this {graphType}; edge thickness and
        opacity show how many games they share. Click a node to open its page.
      </p>
      <GraphView snapshot={snapshot} initialView="network" initialHoverOnly={false} />
    </div>
  );
}
