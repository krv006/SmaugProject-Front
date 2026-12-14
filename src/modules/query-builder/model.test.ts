import { describe, expect, it } from "vitest";
import type { ResultColumn } from "@/shared/api";
import {
  initialDraft,
  operators,
  outputNames,
  readableSpec,
  serialize,
} from "./model";

const fields: ResultColumn[] = [
  { name: "amount", type: "number" },
  { name: "active", type: "boolean" },
  { name: "note", type: "string" },
  { name: "created", type: "date" },
  { name: "category", type: "category" },
  { name: "misc", type: "other" },
];
const draft = () => initialDraft({ table_id: "table" });
describe("visual QuerySpec", () => {
  it("preserves typed scalar values and serializes one level of OR", () => {
    const form = draft();
    form.filters = [
      { column: "amount", op: "eq", value: 0 },
      {
        any_of: [
          { column: "active", op: "eq", value: false },
          { column: "note", op: "eq", value: "" },
        ],
      },
      { column: "created", op: "between", value: ["2026-01-01", "2026-02-01"] },
      { column: "misc", op: "is_null", value: "ignored" },
    ];
    expect(serialize(form, fields, "postgres")).toEqual({
      errors: [],
      spec: {
        ...form,
        filters: [
          ...form.filters.slice(0, 3),
          { column: "misc", op: "is_null", value: null },
        ],
      },
    });
  });
  it("rejects missing values, reversed or impossible dates, and incompatible operators", () => {
    for (const filter of [
      { column: "amount", op: "eq", value: "" },
      { column: "active", op: "eq", value: "false" },
      { column: "active", op: "in", value: [false] },
      { column: "note", op: "contains", value: "" },
      { column: "created", op: "between", value: ["2026-02-01", "2026-01-01"] },
      { column: "created", op: "eq", value: "2026-02-30" },
      { column: "created", op: "last_days", value: 3651 },
    ]) {
      const parsed = readableSpec({ ...draft(), filters: [filter] });
      if (!parsed.success) throw parsed.error;
      expect(
        serialize(
          initialDraft(parsed.data.source, parsed.data),
          fields,
          "postgres",
        ).errors,
      ).toEqual(["filters"]);
    }
    expect(operators("other")).toEqual(["is_null", "not_null"]);
    expect(operators("datetime")).toContain("gte");
  });
  it("rejects nested or empty OR groups, an ambiguous source, and oversized lists", () => {
    for (const filters of [
      [{ any_of: [{ any_of: [{ column: "note", op: "eq", value: "" }] }] }],
      [{ any_of: [] }],
      Array(21).fill({ column: "note", op: "eq", value: "" }),
    ])
      expect(readableSpec({ ...draft(), filters }).success).toBe(false);
    expect(
      readableSpec({ ...draft(), source: { table_id: "a", question_id: "b" } })
        .success,
    ).toBe(false);
  });
  it("validates summary compatibility and derives unique ordered output names", () => {
    const form = draft();
    form.group_by = [{ column: "created", step: "quarter" }];
    form.aggregations = [
      { func: "count" },
      { func: "count" },
      { func: "median", column: "amount" },
    ];
    expect(outputNames(form, fields)).toEqual([
      "created",
      "count",
      "count_2",
      "median_amount",
    ]);
    form.order_by = [{ by: "count_2", direction: "desc" }];
    form.limit = 10000;
    expect(serialize(form, fields, "postgres").spec?.order_by).toEqual(
      form.order_by,
    );
    expect(serialize(form, fields, "mysql").errors).toEqual(["aggregations"]);
    form.columns = ["active"];
    form.group_by = [{ column: "active", step: "month" }];
    form.order_by = [{ by: "amount" }];
    form.limit = 10001;
    expect(serialize(form, fields, "postgres").errors).toEqual(["limit"]);
    form.limit = 10000;
    expect(serialize(form, fields, "postgres").errors).toEqual([
      "columns",
      "group_by",
      "order_by",
    ]);
  });
});
