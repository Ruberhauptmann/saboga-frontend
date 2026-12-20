import type { components } from "../apischema";
import {
  Link,
  useLoaderData,
} from "react-router-dom";
import EntityNetwork from "../components/entityNetwork";
import SimilarEntities from "../components/similarEntities";

type Family = components["schemas"]["FamilyDetail"];

function Family() {
  const family = useLoaderData() as Family;

  return (
    <div className="space-y-6">
      <title>{family.name}</title>

      <h1 className="text-3xl">
        {family.name}{" "}
      </h1>

      Games:
      {family.boardgames!.map((game) => (
          <Link to={`/boardgame/${game.bgg_id}`}><h1 className="text-3xl">{game.name}</h1></Link>
      ))}

      <EntityNetwork graphType="family" bggId={family.bgg_id} />

      <SimilarEntities
        graphType="family"
        bggId={family.bgg_id}
        basePath="/family"
      />
    </div>
  );
}

export default Family;
