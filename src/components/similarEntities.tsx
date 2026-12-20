import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { components } from "../apischema";
import fetchFromApi from "../functions/apiBaseService";

type SimilarNode = components["schemas"]["SimilarNode"];

/** Node-id prefixes of the heterogeneous graph mapped to detail routes. */
const HETEROGENEOUS_ROUTES: Record<string, string> = {
  game: "/boardgame",
  category: "/category",
  mechanic: "/mechanic",
  designer: "/designer",
  family: "/family",
};

/** Where a result node links to, derived from its node id. */
function routeFor(node: SimilarNode, fallbackBase: string): string {
  const prefix = node.id.split("-")[0];
  const base = HETEROGENEOUS_ROUTES[prefix];
  if (base !== undefined && node.bgg_id != null) return `${base}/${node.bgg_id}`;
  if (node.bgg_id != null) return `${fallbackBase}/${node.bgg_id}`;
  return "#";
}

function formatScore(node: SimilarNode): string {
  const percent = Math.round(node.similarity * 100);
  return `${percent}%`;
}

/**
 * The most similar entities to one node inside a stored co-occurrence
 * graph ("if you like this…"). On the heterogeneous graph this is
 * node2vec similarity between games; on projections it is cosine over
 * lift vectors. Shows why nothing can be listed when the graph is not
 * built, unreachable, or the node was pruned from it.
 */
export default function SimilarEntities({
  graphType,
  bggId,
  limit = 10,
  title,
  description,
  basePath,
}: {
  graphType: string;
  bggId: number;
  limit?: number;
  /** Heading; defaults to "Similar {graphType}". */
  title?: string;
  /** One-line explanation shown under the heading. */
  description?: string;
  /** Detail-route prefix for same-type results, e.g. "/category". */
  basePath?: string;
}) {
  const [results, setResults] = useState<SimilarNode[] | null>(null);
  const [metric, setMetric] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setResults(null);
    setError(null);
    setLoading(true);
    fetchFromApi("/graphs/{graph_type}/similar", {
      params: {
        path: { graph_type: graphType },
        query: { bgg_id: bggId, limit: String(limit) },
      },
    })
      .then(({ data }) => {
        if (cancelled) return;
        const similarity = data as components["schemas"]["GraphSimilarity"];
        setResults(similarity.results);
        const meta = similarity.meta as { metric?: string } | null;
        setMetric(typeof meta?.metric === "string" ? meta.metric : null);
        setLoading(false);
      })
      .catch(async (thrown) => {
        if (cancelled) return;
        // fetchFromApi throws a Response whose body is the error message.
        setError(
          thrown instanceof Response ? await thrown.text() : "Lookup failed.",
        );
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [graphType, bggId, limit]);

  if (loading) return null;

  const fallbackBase = basePath ?? `/${graphType}`;

  if (error || !results || results.length === 0) {
    return (
      <div className="bg-base-200 rounded-md p-4 space-y-1">
        <h2 className="text-xl">{title ?? `Similar ${graphType}`}</h2>
        <p className="text-xs opacity-60">
          {error
            ? `Not available: ${error}`
            : "Nothing found in the current graph snapshot."}
        </p>
      </div>
    );
  }

  return (
    <div className="bg-base-200 rounded-md p-4 space-y-2">
      <h2 className="text-xl">{title ?? `Similar ${graphType}`}</h2>
      <p className="text-xs opacity-60">
        {description ??
          `Entities that occur in the same contexts as this ${graphType}, by ${metric ?? "graph"} similarity.`}
      </p>
      <ul className="divide-y divide-base-300">
        {results.map((node) => (
          <li key={node.id} className="py-1.5 flex items-baseline gap-2">
            <Link to={routeFor(node, fallbackBase)} className="link link-hover">
              {node.label}
            </Link>
            {node.bgg_rank != null && (
              <span className="text-xs opacity-60">rank {node.bgg_rank}</span>
            )}
            {node.bgg_average_rating != null && (
              <span className="text-xs opacity-60">
                ★ {node.bgg_average_rating.toFixed(1)}
              </span>
            )}
            <span className="ml-auto text-xs whitespace-nowrap">
              {formatScore(node)}
              {node.shared_neighbors > 0 && (
                <span className="opacity-60"> · {node.shared_neighbors} shared</span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
