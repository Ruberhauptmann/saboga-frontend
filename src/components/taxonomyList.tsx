import { Link } from "react-router-dom";

type TaxonomyEntry = {
  bgg_id: number;
  name: string;
  boardgame_count: number;
};

export default function TaxonomyList({
  title,
  basePath,
  entries,
}: {
  title: string;
  basePath: string;
  entries: TaxonomyEntry[];
}) {
  return (
    <div className="max-w-full">
      <title>{title}</title>

      <h1 className="text-2xl mb-4">{title}</h1>

      <ul className="grid md:grid-cols-2 lg:grid-cols-3 gap-1">
        {entries.map((entry) => (
          <li key={entry.bgg_id}>
            <Link
              to={`${basePath}/${entry.bgg_id}`}
              className="flex justify-between hover:bg-base-200 rounded px-2 py-1"
            >
              <span className="truncate">{entry.name}</span>
              <span className="opacity-70 whitespace-nowrap ml-2">
                {entry.boardgame_count}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
