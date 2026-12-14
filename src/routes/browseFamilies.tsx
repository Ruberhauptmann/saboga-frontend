import { useLoaderData } from "react-router-dom";
import TaxonomyList from "../components/taxonomyList";
import type { components } from "../apischema";

type Family = components["schemas"]["FamilyList"];

function BrowseFamilies() {
  const families = useLoaderData() as Family[];

  return (
    <TaxonomyList title="Families" basePath="/family" entries={families} />
  );
}

export default BrowseFamilies;
