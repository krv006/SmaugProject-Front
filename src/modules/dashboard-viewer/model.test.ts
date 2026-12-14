import { describe, expect, it } from "vitest";
import type { DashboardFilter, DashboardSummary } from "@/shared/api";
import {
  discover,
  exportFilename,
  exportParams,
  readFilters,
  validatedValue,
  writeFilters,
} from "./model";

const definitions: DashboardFilter[] = [
  {
    id: "region",
    name: "Region",
    type: "category",
    default: { op: "eq", value: "East" },
  },
  { id: "amount", name: "Amount", type: "number" },
  { id: "date", name: "Date", type: "date" },
];

describe("Dashboard Viewer filters", () => {
  it("round-trips sorted identifiers, zero, multilingual category values and explicit clears", () => {
    const params = writeFilters(new URLSearchParams("other=1&filter.old=2"), {
      region: { op: "in", value: ["Toshkent", "Москва"] },
      amount: { op: "gte", value: 0 },
      date: null,
    });
    expect([...params.keys()]).toEqual([
      "other",
      "filter.amount",
      "filter.date",
      "filter.region",
    ]);
    expect(readFilters(params, definitions)).toEqual({
      region: { op: "in", value: ["Toshkent", "Москва"] },
      amount: { op: "gte", value: 0 },
      date: null,
    });
    expect(writeFilters(params, {}).toString()).toBe("other=1");
  });

  it("rejects invalid and obsolete values without clearing saved defaults", () => {
    const params = new URLSearchParams();
    params.set(
      "filter.amount",
      JSON.stringify({ op: "between", value: [3, -1] }),
    );
    params.set(
      "filter.date",
      JSON.stringify({ op: "between", value: ["2026-02-30", "2026-03-05"] }),
    );
    params.set(
      "filter.region",
      JSON.stringify({ op: "in", value: [{ arbitrary: true }] }),
    );
    params.set("filter.old", "null");
    expect(readFilters(params, definitions)).toEqual({});
    expect(
      validatedValue("date", {
        op: "between",
        value: ["2024-02-29", "2024-03-01"],
      }),
    ).toEqual({
      op: "between",
      value: ["2024-02-29", "2024-03-01"],
    });
  });

  it("exports only the card mapping and retains a clear that overrides its default", () => {
    const card = { filter_mappings: { region: "zone" } };
    expect(
      exportParams(
        card,
        { region: null, amount: { op: "gte", value: 0 } },
        "xlsx",
      ),
    ).toEqual({
      format: "xlsx",
      filters: '{"region":null}',
    });
    expect(exportFilename("../Q1/2026:*", "xlsx")).toBe("_Q1_2026__.xlsx");
  });
});

it("searches authorized metadata and sorts by name or timestamp", () => {
  const items = [
    {
      id: "1",
      name: "Zulu",
      collection_id: "sales",
      description: "North",
      updated_at: "2026-10-01",
    },
    {
      id: "2",
      name: "Alpha",
      collection_id: "sales",
      description: "North",
      updated_at: "2026-01-01",
    },
    {
      id: "3",
      name: "Other",
      collection_id: "finance",
      description: null,
      updated_at: "2026-01-01",
    },
  ] as DashboardSummary[];
  expect(
    discover(items, "NORTH", "sales", "updated", "en").map((item) => item.id),
  ).toEqual(["1", "2"]);
  expect(
    discover(items, "", "sales", "name", "en").map((item) => item.id),
  ).toEqual(["2", "1"]);
});
