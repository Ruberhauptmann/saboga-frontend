import type { components } from "../apischema";
import { Link, useLoaderData, useNavigation } from "react-router-dom";
import imageResolver from "../functions/imageResolver.tsx";
import RankTrendChart, {
  type RankTrendPoint,
} from "../components/rankTrendChart.tsx";
import SimilarEntities from "../components/similarEntities.tsx";

type BoardgameDetail = components["schemas"]["BoardgameDetail"];

function Boardgame() {
  const boardgame = useLoaderData() as BoardgameDetail;
  const navigation = useNavigation();

  if (navigation.state === "loading") {
    return (
      <span className="loading loading-dots loading-md text-primary"></span>
    );
  }

  return (
    <div>
      <title>{boardgame.name}</title>

      <div className="flex flex-wrap md:flex-nowrap gap-8">
        <div className="md:basis-1/3 md:w-1/2 lg:w-1/3 flex-grow max-w-full flex-shrink-0">
          <img
            className="max-w-64 pl-4 object-contain mx-auto"
            src={imageResolver(boardgame.image)}
            alt="Boardgame cover"
          />
        </div>

        <div className="md:basis-2/3 flex-grow min-w-0">
          <div className="flex mb-2">
            <h1 className="text-3xl">
              {boardgame.name}{" "}
              <span className="text-sm font-bold">
                ({boardgame.year_published})
              </span>
            </h1>

            <div className="max-w-8 ml-2">
              <a
                href={"https://boardgamegeek.com/boardgame/" + boardgame.bgg_id}
                target="_blank"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="30"
                  height="38"
                  viewBox="0 0 30 38"
                >
                  <g fill="none" fillRule="evenodd">
                    <polygon
                      fill="#FF5100"
                      points="24.87 7.01 21.107 8.035 24.792 0 .9 8.794 2.206 19.327 0 21.454 6.577 37.93 20.558 32.779 25.418 21.37 23.331 19.358"
                    />
                  </g>
                </svg>
              </a>
            </div>
          </div>

          <div className="container bg-base-200 p-4 mb-2 rounded-md">
            {boardgame.designers.map((entry) => (
              <span>{entry.name} </span>
            ))}

            <p>
              {boardgame.minplayers} - {boardgame.maxplayers} players
            </p>

            <p>
              {boardgame.minplaytime} - {boardgame.maxplaytime} min
            </p>
          </div>

          <RankTrendChart trend={boardgame.rank_trend as RankTrendPoint[]} />

          <article className="prose whitespace-pre-wrap">
            <p>{boardgame.description}</p>
          </article>

          <div className="container">
            <div className="mb-2">
              {boardgame.categories.map((entry) => (
                <Link to={`/category/${entry.bgg_id}`}>
                  <div className="badge badge-outline badge-neutral">
                    {entry.name}
                  </div>
                </Link>
              ))}
            </div>
            <div className="mb-2">
              {boardgame.families.map((entry) => (
                <Link to={`/family/${entry.bgg_id}`}>
                  <div className="badge badge-outline badge-neutral">
                    {entry.name}
                  </div>
                </Link>
              ))}
            </div>
            <div className="mb-2">
              {boardgame.mechanics.map((entry) => (
                <Link to={`/mechanic/${entry.bgg_id}`}>
                  <div className="badge badge-outline badge-neutral">
                    {entry.name}
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <SimilarEntities
            graphType="heterogeneous"
            bggId={boardgame.bgg_id}
            title="Similar games"
            basePath="/boardgame"
          />
        </div>
      </div>
    </div>
  );
}

export default Boardgame;
