import { useLoaderData } from "react-router-dom";
import TaxonomyList from "../components/taxonomyList";
import type { components } from "../apischema";

type Mechanic = components["schemas"]["MechanicList"];

function BrowseMechanics() {
  const mechanics = useLoaderData() as Mechanic[];

  return (
    <TaxonomyList title="Mechanics" basePath="/mechanic" entries={mechanics} />
  );
}

export default BrowseMechanics;
