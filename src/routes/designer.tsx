import type { components } from "../apischema";
import {
  Link,
  useLoaderData,
} from "react-router-dom";
import EntityNetwork from "../components/entityNetwork";
import SimilarEntities from "../components/similarEntities";

type Designer = components["schemas"]["DesignerDetail"];

function Designer() {
  const designer = useLoaderData() as Designer;

  return (
    <div className="space-y-6">
      <title>{designer.name}</title>

      <h1 className="text-3xl">
        {designer.name}{" "}
      </h1>

      Games:
      {designer.boardgames!.map((game) => (
          <Link to={`/boardgame/${game.bgg_id}`}><h1 className="text-3xl">{game.name}</h1></Link>
      ))}

      <EntityNetwork graphType="designer" bggId={designer.bgg_id} />

      <SimilarEntities
        graphType="designer"
        bggId={designer.bgg_id}
        basePath="/designer"
      />
    </div>
  );
}

export default Designer;
