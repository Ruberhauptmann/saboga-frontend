import { Link, useLoaderData } from "react-router-dom";
import { SearchResult } from "../types/search_result";

const TYPE_LABELS: Record<SearchResult["type"], string> = {
  boardgame: "Boardgame",
  category: "Category",
  designer: "Designer",
  family: "Family",
  mechanic: "Mechanic",
};

export default function SearchResults() {
  const { data } = useLoaderData() as { data: SearchResult[] };

  return (
    <div className="space-y-4">
      {data.length === 0 ? (
        <p>No results found.</p>
      ) : (
        data.map((result, index) => (
          <div key={`${result.type}-${result.data.bgg_id}-${index}`} className="border p-4 rounded">
            <span className="badge badge-outline badge-sm mr-2 align-middle">
              {TYPE_LABELS[result.type]}
            </span>
            <Link
              to={`/${result.type}/${result.data.bgg_id}`}
              className="text-lg font-semibold align-middle"
            >
              {result.data.name}
            </Link>
          </div>
        ))
      )}
    </div>
  );
}
