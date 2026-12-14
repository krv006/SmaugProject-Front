import { collectionPath, hierarchy } from "@/core/collection";
import { describe, expect, it } from "vitest";
import { user } from "@/test-user";
import type { QuestionOut } from "@/shared/api";
import { filterQuestions, questionAccess, variantOf } from "./questions";

const question: QuestionOut = {
  id: "1",
  name: "Revenue",
  description: null,
  collection_id: null,
  data_source_id: null,
  mode: "builder",
  sql: null,
  query_spec: null,
  viz_type: "bar",
  viz_settings: { version: 1, variant: "horizontal" },
  cache_ttl: null,
  result_columns: [],
  created_by: null,
  created_at: "2026-12-12",
  updated_at: "2026-12-12",
  can_edit: true,
};
describe("saved questions", () => {
  it("filters by name, definition kind, location and persisted variant", () => {
    expect(variantOf(question)).toBe("horizontal");
    expect(
      filterQuestions(
        [question],
        new URLSearchParams("q=VEN&mode=builder&collection=-&viz=horizontal"),
        "en",
      ),
    ).toEqual([question]);
    expect(
      filterQuestions([question], new URLSearchParams("mode=sql"), "en"),
    ).toEqual([]);
  });
  it("does not infer permission to edit or duplicate a definition from metadata access", () => {
    expect(
      questionAccess({ ...user, role: "analyst" }, question, []),
    ).toMatchObject({ manage: true, edit: false, duplicate: false });
    expect(
      questionAccess({ ...user, role: "viewer" }, question, []),
    ).toMatchObject({ manage: false, edit: false, duplicate: false });
  });
  it("returns no collection path for an unknown collection", () => {
    expect(collectionPath(hierarchy([]), "unavailable", "Personal")).toBe("");
  });
});
