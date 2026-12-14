import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { components } from "../apischema";
import type { SearchResult } from "../types/search_result";
import fetchFromApi from "../functions/apiBaseService";

type GraphPath = components["schemas"]["GraphPath"];

/**
 * Search-as-you-type picker restricted to one entity type, backed by
 * the global /search endpoint.
 */
export function EntityPicker({
  graphType,
  placeholder,
  onPick,
}: {
  graphType: string;
  placeholder: string;
  onPick: (bggId: number, label: string) => void;
}) {
  const [term, setTerm] = useState("");
  const [options, setOptions] = useState<SearchResult[]>([]);
  const [open, setOpen] = useState(false);
  const debounce = useRef<ReturnType<typeof setTimeout>>(null);

  useEffect(() => {
    if (debounce.current) clearTimeout(debounce.current);
    if (term.trim().length < 2) {
      setOptions([]);
      return;
    }
    debounce.current = setTimeout(async () => {
      try {
        const { data } = await fetchFromApi("/search", {
          params: { query: { query: term.trim() } },
        });
        if (Array.isArray(data)) {
          setOptions(
            (data as SearchResult[]).filter(
              (result) => result.type === graphType,
            ),
          );
          setOpen(true);
        }
      } catch {
        setOptions([]);
      }
    }, 250);
    return () => {
      if (debounce.current) clearTimeout(debounce.current);
    };
  }, [term, graphType]);

  return (
    <div className="relative">
      <input
        type="text"
        className="input input-sm input-bordered w-56"
        placeholder={placeholder}
        value={term}
        onChange={(event) => setTerm(event.target.value)}
        onFocus={() => options.length > 0 && setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
      />
      {open && options.length > 0 && (
        <ul className="absolute z-50 mt-1 w-full bg-base-100 shadow-md rounded-box max-h-60 overflow-y-auto">
          {options.slice(0, 8).map((result) => (
            <li key={result.data.bgg_id} className="hover:bg-base-200">
              <button
                type="button"
                className="block w-full text-left p-2 text-sm"
                onClick={() => {
                  onPick(result.data.bgg_id, result.data.name ?? "");
                  setTerm(result.data.name ?? "");
                  setOpen(false);
                }}
              >
                {result.data.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * Shortest-path finder between two entities of the current graph
 * (collaboration distance for designers).
 */
export default function PathFinder({
  graphType,
  entityLabel,
}: {
  graphType: string;
  entityLabel: string;
}) {
  const [from, setFrom] = useState<{ id: number; label: string } | null>(null);
  const [to, setTo] = useState<{ id: number; label: string } | null>(null);
  const [path, setPath] = useState<GraphPath | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const find = async () => {
    if (from == null || to == null || loading) return;
    setLoading(true);
    setError(null);
    setPath(null);
    try {
      const { data } = await fetchFromApi("/graphs/{graph_type}/path", {
        params: {
          path: { graph_type: graphType },
          query: { from_bgg_id: from.id, to_bgg_id: to.id },
        },
      });
      setPath(data as GraphPath);
    } catch (thrown) {
      // fetchFromApi throws a Response whose body is the error message.
      setError(
        thrown instanceof Response ? await thrown.text() : "Path lookup failed.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-base-200 rounded-md p-4 space-y-3">
      <h2 className="text-lg font-semibold">
        Connection finder
      </h2>
      <p className="text-sm opacity-70">
        Shortest chain of shared games between two {entityLabel.toLowerCase()}.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <EntityPicker
          graphType={graphType}
          placeholder={`From ${entityLabel.toLowerCase()}…`}
          onPick={(id, label) => setFrom({ id, label })}
        />
        <EntityPicker
          graphType={graphType}
          placeholder={`To ${entityLabel.toLowerCase()}…`}
          onPick={(id, label) => setTo({ id, label })}
        />
        <button
          type="button"
          className="btn btn-sm btn-primary"
          disabled={from == null || to == null || loading}
          onClick={find}
        >
          {loading ? <span className="loading loading-spinner loading-xs" /> : "Find path"}
        </button>
      </div>

      {error && (
        <div role="alert" className="alert alert-error text-sm">
          <span>{error}</span>
        </div>
      )}

      {path && (
        <div className="text-sm">
          <p className="mb-1">
            <strong>{path.distance}</strong> step
            {path.distance === 1 ? "" : "s"} from{" "}
            <strong>{path.path[0]?.label}</strong> to{" "}
            <strong>{path.path[path.path.length - 1]?.label}</strong>:
          </p>
          <p className="flex flex-wrap items-center gap-1">
            {path.path.map((node, index) => (
              <span key={node.id} className="flex items-center gap-1">
                {index > 0 && <span className="opacity-50">→</span>}
                <Link
                  to={`/${graphType}/${node.bgg_id ?? ""}`}
                  className="link"
                >
                  {node.label}
                </Link>
              </span>
            ))}
          </p>
        </div>
      )}
    </div>
  );
}
