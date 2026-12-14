import { useLoaderData } from "react-router-dom";
import TaxonomyList from "../components/taxonomyList";
import type { components } from "../apischema";

type Category = components["schemas"]["CategoryList"];

function BrowseCategories() {
  const categories = useLoaderData() as Category[];

  return (
    <TaxonomyList
      title="Categories"
      basePath="/category"
      entries={categories}
    />
  );
}

export default BrowseCategories;
