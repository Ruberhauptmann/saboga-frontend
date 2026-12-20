import { Link, useLoaderData, useNavigation } from "react-router-dom";
import GraphView, { type GraphSnapshot } from "../components/graphView";
import TasteMap from "../components/tasteMap";
import PathFinder from "../components/pathFinder";

const GRAPH_TYPES = [
  "mechanic",
  "category",
  "designer",
  "family",
  "designer_style",
  "category_mechanic",
  "heterogeneous",
] as const;

const TYPE_LABELS: Record<string, string> = {
  mechanic: "Mechanics",
  category: "Categories",
  designer: "Designers",
  family: "Families",
  designer_style: "Designer styles",
  category_mechanic: "Category ↔ mechanics",
  heterogeneous: "Games ↔ attributes",
};

function Graph() {
  const navigation = useNavigation();
  const snapshot = useLoaderData() as GraphSnapshot;

  if (navigation.state === "loading") {
    return (
      <span className="loading loading-dots loading-md text-primary"></span>
    );
  }

  const meta = snapshot.meta;

  return (
    <div className="max-w-full space-y-4">
      <title>{`${snapshot.graph_type} graph`}</title>

      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-2xl">
          {TYPE_LABELS[snapshot.graph_type] ?? snapshot.graph_type} graph
        </h1>
        <div className="join ml-2">
          {GRAPH_TYPES.map((type) => (
            <Link
              key={type}
              to={`/graphs/${type}`}
              className={`join-item btn btn-xs ${
                type === snapshot.graph_type ? "btn-primary" : "btn-outline"
              }`}
            >
              {TYPE_LABELS[type]}
            </Link>
          ))}
        </div>
      </div>

      {meta && meta.node_count != null && (
        <div className="flex flex-wrap gap-4 text-sm">
          <span>
            <strong>{meta.node_count}</strong> nodes
          </span>
          <span>
            <strong>{meta.edge_count}</strong> edges
          </span>
          {meta.modularity != null && (
            <span>
              modularity <strong>{meta.modularity}</strong>
            </span>
          )}
          {meta.density != null && (
            <span>
              density <strong>{meta.density}</strong>
            </span>
          )}
          <span>
            min shared games{" "}
            <strong>{meta.min_edge_weight}</strong>
          </span>
        </div>
      )}

      {snapshot.graph_type === "heterogeneous" ? (
        <TasteMap
          nodes={snapshot.nodes}
          coords={snapshot.embeddings?.coords ?? {}}
          method={snapshot.embeddings?.method}
        />
      ) : (
        <>
          <GraphView snapshot={snapshot} />

          <p className="text-xs opacity-60">        Gold nodes are hubs (most connected), black nodes connect otherwise
        separate clusters (bridges), other colors are communities. Edges are
        drawn between entities sharing games; use the controls above to hide
        weak edges or show them only while hovering. Click a node to open its
        page.
          </p>
        </>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        {meta && meta.hubs.length > 0 && (
          <div className="bg-base-200 rounded-md p-4">
            <h2 className="text-lg font-semibold mb-2">Hubs</h2>
            <ol className="space-y-1 text-sm">
              {meta.hubs.map((hub) => (
                <li key={hub.node_id} className="flex justify-between">
                  <span className="truncate">
                    <span
                      className="inline-block w-2 h-2 rounded-full mr-1 align-middle"
                      style={{ backgroundColor: "#f0b400" }}
                    />
                    <Link
                      to={`/${snapshot.graph_type}/${hub.node_id.split("-")[1]!}`}
                      className="link"
                    >
                      {hub.label}
                    </Link>
                  </span>
                  <span className="opacity-70 whitespace-nowrap ml-2">
                    {hub.degree} neighbours · weight {hub.weighted_degree}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        )}

        {meta && meta.communities.length > 0 && (
          <div className="bg-base-200 rounded-md p-4">
            <h2 className="text-lg font-semibold mb-2">
              Communities ({meta.communities.length})
            </h2>
            <ol className="space-y-1 text-sm">
              {meta.communities.map((community) => (
                <li key={community.id} className="flex justify-between">
                  <span className="truncate">
                    <span
                      className="inline-block w-2 h-2 rounded-full mr-1 align-middle"
                      style={{
                        backgroundColor:
                          ["#e41a1c", "#377eb8", "#4daf4a", "#984ea3"][
                            community.id % 4
                          ],
                      }}
                    />
                    {community.top_labels.join(", ")}
                  </span>
                  <span className="opacity-70 whitespace-nowrap ml-2">
                    {community.size} nodes
                  </span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>

      {/* The path endpoint only supports the plain projections. */}
      {(["mechanic", "category", "designer", "family"] as const).includes(
        snapshot.graph_type as "mechanic" | "category" | "designer" | "family",
      ) && (
        <PathFinder
          graphType={snapshot.graph_type}
          entityLabel={TYPE_LABELS[snapshot.graph_type] ?? snapshot.graph_type}
        />
      )}
    </div>
  );
}

export default Graph;
