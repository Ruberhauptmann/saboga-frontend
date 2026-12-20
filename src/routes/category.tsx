import type { components } from "../apischema";
import {
  Link,
  useLoaderData,
} from "react-router-dom";
import EntityNetwork from "../components/entityNetwork";
import SimilarEntities from "../components/similarEntities";

type Category = components["schemas"]["CategoryDetail"];

function Category() {
  const category = useLoaderData() as Category;

  return (
    <div className="space-y-6">
      <title>{category.name}</title>

      <h1 className="text-3xl">
        {category.name}{" "}
      </h1>

      Game:
      {category.boardgames!.map((game) => (
          <Link to={`/boardgame/${game.bgg_id}`}><h1 className="text-3xl">{game.name}</h1></Link>
      ))}

      <EntityNetwork graphType="category" bggId={category.bgg_id} />

      <SimilarEntities
        graphType="category"
        bggId={category.bgg_id}
        basePath="/category"
      />
    </div>
  );
}

export default Category;
