import type { components } from "../apischema";
import {
  Link,
  useLoaderData,
} from "react-router-dom";
import EntityNetwork from "../components/entityNetwork";
import SimilarEntities from "../components/similarEntities";

type Mechanic = components["schemas"]["MechanicDetail"];

function Mechanic() {
  const mechanic = useLoaderData() as Mechanic;

  return (
    <div className="space-y-6">
      <title>{mechanic.name}</title>

      <h1 className="text-3xl">
        {mechanic.name}{" "}
      </h1>

      Games:
      {mechanic.boardgames!.map((game) => (
          <Link to={`/boardgame/${game.bgg_id}`}><h1 className="text-3xl">{game.name}</h1></Link>
      ))}

      <EntityNetwork graphType="mechanic" bggId={mechanic.bgg_id} />

      <SimilarEntities
        graphType="mechanic"
        bggId={mechanic.bgg_id}
        basePath="/mechanic"
      />
    </div>
  );
}

export default Mechanic;
