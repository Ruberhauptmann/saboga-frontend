import type { components } from "../apischema";

type Boardgame = components["schemas"]["BoardgameList"];
type Category = components["schemas"]["CategoryList"];
type Designer = components["schemas"]["DesignerList"];
type Family = components["schemas"]["FamilyList"];
type Mechanic = components["schemas"]["MechanicList"];

export type SearchResult =
  | { type: "boardgame"; data: Boardgame }
  | { type: "category"; data: Category }
  | { type: "designer"; data: Designer }
  | { type: "family"; data: Family }
  | { type: "mechanic"; data: Mechanic };
