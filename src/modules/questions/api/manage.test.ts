import { QueryClient } from "@tanstack/react-query";
import { expect, it, vi } from "vitest";
import type { QuestionOut } from "@/shared/api";
import { duplicationPayload, metadataPayload, movementPayload } from "./manage";
import { refreshQuestionCaches } from "./queries";

const item: QuestionOut = {
  id: "q1",
  name: "Original",
  description: "Description",
  mode: "sql",
  sql: "select 1",
  query_spec: null,
  cache_ttl: 60,
  collection_id: "old",
  data_source_id: "source",
  viz_type: "kpi",
  viz_settings: { version: 1, variant: "kpi" },
  can_edit: true,
  result_columns: [],
  created_by: "user",
  created_at: "2026-12-12",
  updated_at: "2026-12-12",
};
const input = {
  name: "Copy",
  description: "",
  ttl: "0",
  destination: "target",
};

it("keeps metadata and movement patches limited to their own fields", () => {
  expect(metadataPayload(input)).toEqual({
    name: "Copy",
    description: null,
    cache_ttl: 0,
  });
  expect(metadataPayload({ ...input, ttl: "" }).cache_ttl).toBeNull();
  expect(movementPayload("target")).toEqual({ collection_id: "target" });
  expect(movementPayload("")).toEqual({ collection_id: null });
});

it("copies the definition and presentation while retaining the original question", () => {
  expect(duplicationPayload(item, input, "source")).toEqual({
    name: "Copy",
    description: item.description,
    mode: "sql",
    sql: item.sql,
    collection_id: "target",
    data_source_id: "source",
    viz_type: "kpi",
    viz_settings: item.viz_settings,
    cache_ttl: 60,
  });
  expect(item.name).toBe("Original");
});

it("refreshes metadata caches without invalidating analytical results", () => {
  const client = new QueryClient();
  const invalidate = vi.spyOn(client, "invalidateQueries");
  refreshQuestionCaches(client, "user", item);
  expect(client.getQueryData(["question-editor", "user", item.id])).toEqual(
    item,
  );
  expect(invalidate.mock.calls.map(([filters]) => filters?.queryKey)).toEqual([
    ["questions"],
    ["collections"],
    ["collection"],
    ["search"],
    ["navigation"],
    ["home"],
  ]);
  client.clear();
});
