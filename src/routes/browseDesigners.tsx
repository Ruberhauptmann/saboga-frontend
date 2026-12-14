import { useLoaderData } from "react-router-dom";
import TaxonomyList from "../components/taxonomyList";
import type { components } from "../apischema";

type Designer = components["schemas"]["DesignerList"];

function BrowseDesigners() {
  const designers = useLoaderData() as Designer[];

  return (
    <TaxonomyList title="Designers" basePath="/designer" entries={designers} />
  );
}

export default BrowseDesigners;
