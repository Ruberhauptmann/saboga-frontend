import { useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import Graph from "graphology";
import { SigmaContainer, useLoadGraph, useRegisterEvents } from "@react-sigma/core";
import "@react-sigma/core/lib/style.css";
import type { GraphNode } from "./graphView";

const GAME_COLOR = "#377eb8";

/** Heterogeneous node prefixes → frontend detail routes. */
const NODE_ROUTES: Record<string, string> = {
  game: "/boardgame",
  mechanics: "/mechanic",
  categories: "/category",
};

/**
 * The heterogeneous graph's 2D node2vec "taste map": every game placed
 * by its embedding coordinates, so games with similar mechanics and
 * categories sit close together even when they share none directly.
 */
export default function TasteMap({
  nodes,
  coords,
  method,
}: {
  nodes: GraphNode[];
  /** node id → 2D projection of its embedding vector. */
  coords: Record<string, [number, number]>;
  method?: string;
}) {
  const games = useMemo(
    () => nodes.filter((node) => node.type === "game" && node.id in coords),
    [nodes, coords],
  );

  if (games.length === 0) {
    return (
      <div className="bg-base-200 rounded-md p-4 text-sm opacity-70">
        This snapshot has no taste map yet — rebuild the heterogeneous
        graph to compute embeddings.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="relative h-[32rem] rounded-md overflow-hidden border border-base-300">
        <SigmaContainer
          style={{ height: "100%", width: "100%" }}
          options={{ settings: { minCameraRatio: 0.05, maxCameraRatio: 20 } }}
        >
          <TasteMapGraph games={games} coords={coords} />
        </SigmaContainer>
      </div>
      <p className="text-xs opacity-60">
        {games.length} games placed by {method ?? "node2vec"} embeddings:
        nearby games have similar mechanics and categories, even when they
        share none directly. Bigger dots are higher-ranked games; click one
        to open its page.
      </p>
    </div>
  );
}

/** Loads the scatter into sigma and wires up click navigation. */
function TasteMapGraph({
  games,
  coords,
}: {
  games: GraphNode[];
  coords: Record<string, [number, number]>;
}) {
  const loadGraph = useLoadGraph();
  const registerEvents = useRegisterEvents();
  const navigate = useNavigate();

  const graph = useMemo(() => {
    const graph = new Graph();

    // The raw coordinates are a centered PCA projection; rescale them
    // into sigma's unit square, preserving their relative layout.
    const xs = games.map((game) => coords[game.id]![0]);
    const ys = games.map((game) => coords[game.id]![1]);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const scaleX = (x: number) =>
      maxX > minX ? (x - minX) / (maxX - minX) : 0.5;
    const scaleY = (y: number) =>
      maxY > minY ? (y - minY) / (maxY - minY) : 0.5;

    for (const game of games) {
      const [x, y] = coords[game.id]!;
      graph.addNode(game.id, {
        label: game.label,
        x: scaleX(x),
        y: scaleY(y),
        size:
          game.bgg_rank != null
            ? 2 + 4 * Math.exp(-game.bgg_rank / 300)
            : 3,
        color: GAME_COLOR,
      });
    }
    return graph;
  }, [games, coords]);

  useEffect(() => {
    loadGraph(graph);
  }, [graph, loadGraph]);

  useEffect(() => {
    registerEvents({
      clickNode: ({ node }) => {
        // Node ids are "game-<bgg_id>", "mechanics-<id>", …
        const separator = node.indexOf("-");
        if (separator > 0) {
          const prefix = node.slice(0, separator);
          const route = NODE_ROUTES[prefix];
          if (route) {
            navigate(`${route}/${node.slice(separator + 1)}`);
          }
        }
      },
    });
  }, [registerEvents, graph, navigate]);

  return null;
}
