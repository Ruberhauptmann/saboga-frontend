import { Link, useLoaderData } from "react-router-dom";

type GraphSummary = {
  graph_type: string;
  created_at: string;
  updated_at?: string | null;
  meta?: {
    node_count: number;
    edge_count: number;
    modularity?: number;
  } | null;
};

const TYPE_LABELS: Record<string, string> = {
  mechanic: "Mechanics",
  category: "Categories",
  designer: "Designers",
  family: "Families",
  designer_style: "Designer styles",
  category_mechanic: "Category ↔ mechanics",
  heterogeneous: "Games ↔ attributes",
};

function Graphs() {
  const graphs = useLoaderData() as GraphSummary[];

  return (
    <div className="max-w-full">
      <title>Graphs</title>

      <h1 className="text-2xl mb-4">Pattern graphs</h1>

      {/* The heterogeneous graph is not part of the /graphs list response,
          but its detail endpoint (taste map) always exists once built. */}
      <Link
        to="/graphs/heterogeneous"
        className="block bg-base-200 hover:bg-base-300 rounded-md p-4 mb-2"
      >
        <p className="text-lg font-semibold">Games ↔ attributes</p>
        <p className="text-sm opacity-70">
          Taste map: games placed by node2vec embeddings of their mechanics
          and categories.
        </p>
      </Link>

      {graphs.length === 0 ? (
        <p>No graphs built yet.</p>
      ) : (
        <ul className="grid md:grid-cols-2 gap-2">
          {graphs.map((graph) => (
            <li key={graph.graph_type}>
              <Link
                to={`/graphs/${graph.graph_type}`}
                className="block bg-base-200 hover:bg-base-300 rounded-md p-4"
              >
                <p className="text-lg font-semibold">
                  {TYPE_LABELS[graph.graph_type] ?? graph.graph_type}
                </p>
                {graph.meta && (
                  <p className="text-sm opacity-70">
                    {graph.meta.node_count} nodes · {graph.meta.edge_count}{" "}
                    edges
                    {graph.meta.modularity != null
                      ? ` · modularity ${graph.meta.modularity}`
                      : ""}
                  </p>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default Graphs;
