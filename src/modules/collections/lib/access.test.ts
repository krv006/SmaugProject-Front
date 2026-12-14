import { expect, it, vi } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import { user } from "@/test-user";
import { hierarchy } from "@/core/collection";
import type { CollectionOut } from "@/shared/api";
import { collectionRights, destinations } from "./access";
import { permissionsPayload, refreshCollections } from "../api/collections";

const node = (
  id: string,
  parent_id: string | null = null,
  is_personal = false,
): CollectionOut => ({
  id,
  parent_id,
  is_personal,
  level: "edit",
  owner_id: null,
  name: id,
  created_at: "",
});
it("keeps unique identifiers, missing ancestors and cycles safe", () => {
  const tree = hierarchy([
    node("a"),
    node("b", "a"),
    node("b"),
    node("c", "hidden"),
    node("x", "y"),
    node("y", "x"),
  ]);
  expect(tree.trail("b").path.map((row) => row.id)).toEqual(["a", "b"]);
  expect(tree.trail("c")).toEqual({
    path: [node("c", "hidden")],
    complete: false,
  });
  expect(tree.trail("x").complete).toBe(false);
  expect(tree.children.get(null)?.map((row) => row.id)).toEqual([
    "a",
    "c",
    "x",
    "y",
  ]);
});
it("excludes cycles, descendants, inaccessible and cross-scope destinations", () => {
  const root = node("a");
  expect(
    destinations(
      user,
      [
        root,
        node("b", "a"),
        node("c"),
        node("p", null, true),
        { ...node("read"), level: "view" },
      ],
      root,
    ).map((row) => row.id),
  ).toEqual(["c"]);
  expect(collectionRights(user, node("p", null, true))).toEqual({
    writable: true,
    managed: false,
    permissions: false,
  });
  expect(collectionRights({ ...user, role: "viewer" }, root).writable).toBe(
    false,
  );
});
it("serializes only explicit group grants", () => {
  expect(
    permissionsPayload({ finance: "edit", logistics: "none", sales: "view" }),
  ).toEqual({
    permissions: [
      { group_id: "finance", level: "edit" },
      { group_id: "sales", level: "view" },
    ],
  });
});

it("invalidates the collection hierarchy, contents, and affected navigation and content queries", () => {
  const client = new QueryClient();
  const invalidate = vi.spyOn(client, "invalidateQueries");
  refreshCollections(client);
  expect(invalidate.mock.calls.map(([filter]) => filter?.queryKey)).toEqual([
    ["collections"],
    ["collection"],
    ["home"],
    ["navigation"],
    ["search"],
    ["questions"],
    ["question-editor"],
    ["dashboards"],
    ["collection-permissions"],
  ]);
  client.clear();
});
