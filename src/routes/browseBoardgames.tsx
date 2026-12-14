import BoardgameTable from "../components/boardgameTable.tsx";
import {
  NavLink,
  useLoaderData,
  useNavigate,
  useNavigation,
  useSearchParams,
} from "react-router-dom";
import { components } from "../apischema";

type BoardgameInList = components["schemas"]["BoardgameList"];

const ORDERING_OPTIONS = [
  { value: "bgg_rank", label: "Rank (best first)" },
  { value: "-bgg_rank", label: "Rank (worst first)" },
  { value: "name", label: "Name (A-Z)" },
  { value: "-name", label: "Name (Z-A)" },
  { value: "year_published", label: "Year (oldest first)" },
  { value: "-year_published", label: "Year (newest first)" },
  { value: "-bgg_geek_rating", label: "Geek rating (high to low)" },
  { value: "-bgg_average_rating", label: "Average rating (high to low)" },
  { value: "playingtime", label: "Playtime (short first)" },
  { value: "-playingtime", label: "Playtime (long first)" },
];

const FILTER_FIELDS: { name: string; label: string; type: string; placeholder: string }[] = [
  { name: "name", label: "Name", type: "text", placeholder: "Catan..." },
  { name: "year_gte", label: "Year from", type: "number", placeholder: "1990" },
  { name: "year_lte", label: "Year to", type: "number", placeholder: "2020" },
  { name: "rank_gte", label: "Rank from", type: "number", placeholder: "1" },
  { name: "rank_lte", label: "Rank to", type: "number", placeholder: "100" },
  { name: "rating_gte", label: "Rating from", type: "number", placeholder: "7.0" },
  { name: "rating_lte", label: "Rating to", type: "number", placeholder: "10" },
  { name: "players", label: "Players", type: "number", placeholder: "4" },
  { name: "playtime_lte", label: "Max playtime (min)", type: "number", placeholder: "90" },
];

function BrowseBoardgames() {
  const navigation = useNavigation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const { data: boardgames, links } = useLoaderData() as {
    data: BoardgameInList[];
    links: Map<string, Map<string, string>>;
  };

  if (navigation.state === "loading") {
    return (
      <span className="loading loading-dots loading-md text-primary"></span>
    );
  }

  const queryString = searchParams.toString();

  return (
    <div className="max-w-full">
      <title>Browse Boardgames</title>

      <h1 className="text-2xl mb-4">Browse boardgames</h1>

      <form
        className="bg-base-200 rounded-md p-4 mb-4"
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const params = new URLSearchParams();
          for (const [key, value] of data.entries()) {
            if (typeof value === "string" && value) params.set(key, value);
          }
          // Applying filters restarts the listing at page 1.
          navigate(`/browse/boardgame/?${params.toString()}`);
        }}
      >
        <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mb-2">
          {FILTER_FIELDS.map((field) => (
            <label key={field.name} className="form-control">
              <span className="label-text text-sm">{field.label}</span>
              <input
                type={field.type}
                name={field.name}
                step="any"
                placeholder={field.placeholder}
                defaultValue={searchParams.get(field.name) ?? ""}
                className="input input-sm input-bordered w-full"
              />
            </label>
          ))}
          <label className="form-control">
            <span className="label-text text-sm">Order by</span>
            <select
              name="ordering"
              defaultValue={searchParams.get("ordering") ?? "bgg_rank"}
              className="select select-sm select-bordered w-full"
            >
              {ORDERING_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="flex gap-2">
          <button type="submit" className="btn btn-sm btn-primary">
            Apply
          </button>
          <NavLink to="/browse/boardgame/" className="btn btn-sm btn-ghost">
            Reset
          </NavLink>
        </div>
      </form>

      <div className="flex justify-end">
        {["first", "prev", "next", "last"].map((key) => {
          const link = links.get(key);
          if (!link) return null; // Skip if the link doesn't exist

          return (
            <NavLink
              key={key}
              className="px-1 link"
              to={`/browse/boardgame/page/${link.get("page")}${queryString ? `?${queryString}` : ""}`}
            >
              {/* Dynamic label logic: use 'page' for first/last, 'rel' for prev/next */}
              {["first", "last"].includes(key)
                ? link.get("page")
                : link.get("rel")}
            </NavLink>
          );
        })}
      </div>

      <BoardgameTable boardgames={boardgames} />
    </div>
  );
}

export default BrowseBoardgames;
