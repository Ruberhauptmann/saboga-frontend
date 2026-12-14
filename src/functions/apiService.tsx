import type { Params } from "react-router-dom";
import parseLinkHeader from "./parseLinkHeader.tsx";
import fetchFromApi from "./apiBaseService.tsx";
import { SearchResult } from "../types/search_result.ts";

// Query parameters the API understands for boardgame listing/filtering.
const BOARDGAME_FILTER_PARAMS = [
  "name",
  "categories",
  "mechanics",
  "designers",
  "families",
  "year_published",
  "year_gte",
  "year_lte",
  "rank_gte",
  "rank_lte",
  "rating_gte",
  "rating_lte",
  "players",
  "playtime_lte",
  "ordering",
] as const;

export const boardgameListLoader = async ({
  request,
  params,
}: {
  request: Request;
  params: Params<"pageId">;
}) => {
  const queryParams: Record<string, string | number> = {};

  if (params.pageId) queryParams.page = Number(params.pageId);

  const url = new URL(request.url);
  for (const param of BOARDGAME_FILTER_PARAMS) {
    const value = url.searchParams.get(param);
    if (value) queryParams[param] = value;
  }

  const { data, response } = await fetchFromApi("/boardgames/", {
    params: { query: queryParams },
  });

  const links = parseLinkHeader(response.headers.get("link"));
  return { data, links };
};

export const boardgameLoader = async ({
  params,
}: {
  request: Request;
  params: Params<"boardgameId">;
}) => {
  const { data } = await fetchFromApi("/boardgames/{bgg_id}/", {
    params: {
      path: { bgg_id: Number(params.boardgameId!) },
    },
  });

  return data;
};

function createEntityLoader<
  T extends "designerId" | "categoryId" | "familyId" | "mechanicId",
>(
  endpoint:
    | `/designers/{bgg_id}`
    | `/categories/{bgg_id}`
    | `/families/{bgg_id}`
    | `/mechanics/{bgg_id}`,
  paramName: T,
) {
  return async ({ params }: { params: Params<T> }) => {
    const { data } = await fetchFromApi(endpoint, {
      params: { path: { bgg_id: Number(params[paramName]!) } },
    });
    return data;
  };
}

export const designerLoader = createEntityLoader(
  "/designers/{bgg_id}",
  "designerId",
);
export const categoryLoader = createEntityLoader(
  "/categories/{bgg_id}",
  "categoryId",
);
export const familyLoader = createEntityLoader(
  "/families/{bgg_id}",
  "familyId",
);
export const mechanicLoader = createEntityLoader(
  "/mechanics/{bgg_id}",
  "mechanicId",
);

export const categoriesListLoader = async () =>
  (await fetchFromApi("/categories")).data;

export const designerListLoader = async () =>
  (await fetchFromApi("/designers")).data;

export const familiesListLoader = async () =>
  (await fetchFromApi("/families")).data;

export const mechanicsListLoader = async () =>
  (await fetchFromApi("/mechanics")).data;

export const topBoardgamesLoader = async () =>
  (await fetchFromApi("/boardgames/top", { params: { query: { limit: 10 } } }))
    .data;

export const statsLoader = async () => (await fetchFromApi("/stats")).data;

export const graphsListLoader = async () =>
  (await fetchFromApi("/graphs")).data;

export const graphLoader = async ({
  params,
}: {
  params: Params<"graphType">;
}) => {
  const { data } = await fetchFromApi("/graphs/{graph_type}", {
    params: {
      path: { graph_type: params.graphType! },
      query: { with_edges: "true" },
    },
  });
  return data;
};

export const search = async ({ request }: { request: Request }) => {
  const url = new URL(request.url);
  const queryParams = {
    query: url.searchParams.get("query") || "",
    ...(url.searchParams.get("limit")
      ? { limit: Number(url.searchParams.get("limit")!) }
      : {}),
  };

  const { data }: { data: SearchResult[] } = await fetchFromApi("/search", {
    params: { query: queryParams },
  });

  return { data };
};
