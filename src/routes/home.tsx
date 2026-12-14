import { Link, useLoaderData } from "react-router-dom";
import { components } from "../apischema";
import BoardgameTable from "../components/boardgameTable";

type BoardgameInList = components["schemas"]["BoardgameList"];
type StatsResponse = components["schemas"]["StatsResponse"];

type HomeLoaderData = {
  top: BoardgameInList[];
  stats: StatsResponse;
};

const TOTAL_LABELS: Record<string, string> = {
  boardgames: "Boardgames",
  ranked_boardgames: "Ranked",
  rated_boardgames: "Rated",
  categories: "Categories",
  mechanics: "Mechanics",
  designers: "Designers",
  families: "Families",
};

function TopTaxonomy({
  title,
  basePath,
  entries,
}: {
  title: string;
  basePath: string;
  entries: StatsResponse["top_categories"];
}) {
  return (
    <div className="bg-base-200 rounded-md p-4">
      <h2 className="text-lg font-semibold mb-2">{title}</h2>
      <ol className="space-y-1">
        {entries.map((entry, index) => (
          <li key={entry.bgg_id} className="flex justify-between text-sm">
            <span className="truncate">
              {index + 1}.{" "}
              <Link to={`${basePath}/${entry.bgg_id}`} className="link">
                {entry.name}
              </Link>
            </span>
            <span className="opacity-70 whitespace-nowrap ml-2">
              {entry.game_count} games
              {entry.avg_rating != null
                ? ` · ★ ${entry.avg_rating.toFixed(2)}`
                : ""}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function Home() {
  const { top, stats } = useLoaderData() as HomeLoaderData;

  return (
    <div className="space-y-6">
      <title>Saboga</title>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2">
        {Object.entries(stats.totals).map(([key, value]) => (
          <div key={key} className="bg-base-200 rounded-md p-3 text-center">
            <p className="text-2xl font-bold">{value.toLocaleString()}</p>
            <p className="text-sm opacity-70">{TOTAL_LABELS[key] ?? key}</p>
          </div>
        ))}
      </div>

      <div>
        <div className="flex justify-between items-baseline mb-2">
          <h2 className="text-xl">Top ranked games</h2>
          <Link to="/browse/boardgame/" className="link text-sm">
            Browse all
          </Link>
        </div>
        <BoardgameTable boardgames={top} />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <TopTaxonomy
          title="Top categories"
          basePath="/category"
          entries={stats.top_categories}
        />
        <TopTaxonomy
          title="Top mechanics"
          basePath="/mechanic"
          entries={stats.top_mechanics}
        />
        <TopTaxonomy
          title="Top designers"
          basePath="/designer"
          entries={stats.top_designers}
        />
        <TopTaxonomy
          title="Top families"
          basePath="/family"
          entries={stats.top_families}
        />
      </div>

      <div className="bg-base-200 rounded-md p-4">
        <h2 className="text-lg font-semibold mb-2">Games by decade</h2>
        <div className="flex items-end gap-1 h-40 overflow-x-auto">
          {stats.games_by_decade.map((decade) => {
            const max = Math.max(
              ...stats.games_by_decade.map((d) => d.game_count),
            );
            return (
              <div
                key={decade.decade}
                className="flex flex-col items-center justify-end h-full min-w-8 flex-1"
                title={`${decade.game_count} games · avg rating ${decade.avg_rating?.toFixed(2) ?? "n/a"}`}
              >
                <span className="text-xs opacity-70">
                  {decade.game_count}
                </span>
                <div
                  className="w-full bg-primary rounded-t"
                  style={{ height: `${(decade.game_count / max) * 100}%` }}
                />
                <span className="text-xs mt-1">{decade.decade}s</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
