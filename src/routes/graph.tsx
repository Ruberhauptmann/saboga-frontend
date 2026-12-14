import { Link, useLoaderData, useNavigation } from "react-router-dom";
import GraphView, { type GraphSnapshot } from "../components/graphView";

const GRAPH_TYPES = ["mechanic", "category", "designer", "family"] as const;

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
        <h1 className="text-2xl capitalize">{snapshot.graph_type} graph</h1>
        <div className="join ml-2">
          {GRAPH_TYPES.map((type) => (
            <Link
              key={type}
              to={`/graphs/${type}`}
              className={`join-item btn btn-xs ${
                type === snapshot.graph_type ? "btn-primary" : "btn-outline"
              }`}
            >
              {type}
            </Link>
          ))}
        </div>
      </div>

      {meta && (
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

      <GraphView snapshot={snapshot} />

      <p className="text-xs opacity-60">
        Black nodes connect otherwise separate clusters (bridges). Click a node
        to open its page.
      </p>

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
                      style={{
                        backgroundColor:
                          hub.community != null
                            ? ["#e41a1c", "#377eb8", "#4daf4a", "#984ea3"][
                                hub.community % 4
                              ]
                            : "#999",
                      }}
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
    </div>
  );
}

export default Graph;
