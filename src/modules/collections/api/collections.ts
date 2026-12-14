import { queryOptions, type QueryClient } from "@tanstack/react-query";
import {
  readCollection,
  type CollectionLevel,
  type CollectionPermissionsUpdate,
} from "@/shared/api";

export const collectionOptions = (userId: string, id: string) =>
  queryOptions({
    queryKey: ["collection", userId, id],
    queryFn: ({ signal }) => readCollection(id, { signal }),
  });

export function permissionsPayload(
  levels: Record<string, CollectionLevel | "none">,
): CollectionPermissionsUpdate {
  return {
    permissions: Object.entries(levels).flatMap(([group_id, level]) =>
      level === "none" ? [] : [{ group_id, level }],
    ),
  };
}

export function refreshCollections(client: QueryClient) {
  for (const key of [
    "collections",
    "collection",
    "home",
    "navigation",
    "search",
    "questions",
    "question-editor",
    "dashboards",
    "collection-permissions",
  ])
    void client.invalidateQueries({ queryKey: [key] });
}
