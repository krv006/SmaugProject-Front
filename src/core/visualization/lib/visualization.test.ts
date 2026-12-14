import { describe, expect, it } from "vitest";
import {
  backendType,
  defaults,
  infer,
  prepare,
  refs,
  resolve,
  restore,
  serializeSettings,
  suggest,
  formatter,
  dateLabel,
  type Dataset,
} from "..";

const columns = [
  { name: "day", type: "date" },
  { name: "region", type: "category" },
  { name: "value", type: "number" },
  { name: "total", type: "number" },
] satisfies Dataset["columns"];
const data: Dataset = {
  columns,
  rows: [
    ["2026-03-15", "South", 4, 7],
    ["2026-01-01", "North", 0, 5],
    ["2026-02-01", "West", null, 9],
  ],
};

describe("visualization settings", () => {
  it("maps ten display variants to eight API enum values", () => {
    expect(Object.keys(backendType)).toHaveLength(10);
    expect(new Set(Object.values(backendType)).size).toBe(8);
    expect(backendType.horizontal).toBe("bar");
    expect(backendType.donut).toBe("pie");
  });
  it("round trips v1 and accepts partial v1 with defaults", () => {
    const settings = infer("horizontal", columns);
    const payload = serializeSettings(settings);
    expect(payload).toBeDefined();
    expect(restore(payload!)).toEqual({ settings, invalid: false });
    expect(
      restore({
        viz_type: "pie",
        viz_settings: { version: 1, variant: "donut" },
      }).settings,
    ).toEqual(defaults("donut"));
  });
  it("recovers without mutating unknown versions, newer keys, or invalid arguments", () => {
    for (const viz_settings of [
      { version: 0, variant: "horizontal" },
      { version: 2, variant: "horizontal" },
      { version: 1, variant: "donut" },
      { version: 1, variant: "horizontal", format: { decimals: 13 } },
      { version: 1, variant: "horizontal", extra: true },
    ]) {
      const saved = { viz_type: "bar" as const, viz_settings };
      const before = JSON.stringify(saved);
      expect(restore(saved)).toEqual({
        settings: defaults("table"),
        invalid: true,
      });
      expect(JSON.stringify(saved)).toBe(before);
    }
  });
  it("enforces Python's ASCII escaped payload limit", () => {
    const settings = defaults("table");
    settings.table = Array.from({ length: 30 }, (_, index) => ({
      field: { name: "column" + index },
      label: "я".repeat(120),
      hidden: false,
      align: "auto",
    }));
    expect(serializeSettings(settings)).toBeUndefined();
  });
  it("resolves reordered unique names and identifies ambiguous or missing columns", () => {
    expect(resolve(columns.slice().reverse(), { name: "day" })).toBe(3);
    const duplicate = [...columns, columns[0]];
    expect(resolve(duplicate, { name: "day" })).toBe(-1);
    expect(resolve(duplicate, refs(duplicate)[4])).toBe(4);
    expect(resolve(duplicate, { name: "renamed" })).toBe(-1);
    expect(
      prepare(
        { columns: columns.slice(1), rows: data.rows },
        infer("line", columns),
      ),
    ).toEqual({ kind: "issue", issue: "missingField" });
  });
});

describe("analytical transformations", () => {
  it("uses the backend suggestion when compatible and falls back by data shape", () => {
    expect(suggest(data, "table").variant).toBe("table");
    expect(suggest(data, "kpi").variant).toBe("line");
    expect(
      suggest({ columns: [{ name: "value", type: "number" }], rows: [[0]] })
        .variant,
    ).toBe("kpi");
    expect(
      suggest({ columns: columns.slice(1), rows: [["North", 2, 4]] }).variant,
    ).toBe("vertical");
  });
  it("keeps zero and NULL distinct and never creates a KPI by aggregating", () => {
    const settings = infer("kpi", columns);
    expect(prepare({ columns, rows: [data.rows[1]] }, settings)).toEqual({
      kind: "kpi",
      value: 0,
    });
    expect(prepare({ columns, rows: [data.rows[2]] }, settings)).toEqual({
      kind: "kpi",
      value: null,
    });
    expect(prepare(data, settings)).toEqual({
      kind: "issue",
      issue: "kpiShape",
    });
  });
  it("preserves the input, sorts dates and retains nullable points and multiple measures", () => {
    const settings = infer("area", columns);
    settings.mapping.measures.push({ name: "total" });
    const chart = prepare(data, settings);
    expect(chart).toMatchObject({
      kind: "chart",
      categories: ["2026-01-01", "2026-02-01", "2026-03-15"],
      series: [{ values: [0, null, 4] }, { values: [5, 9, 7] }],
    });
    expect(data.rows[0][0]).toBe("2026-03-15");
  });
  it("pivots without aggregation and rejects duplicate cells", () => {
    const settings = infer("pivot", columns);
    const prepared = prepare(data, settings);
    expect(prepared).toMatchObject({
      kind: "pivot",
      rows: [
        ["2026-03-15", 4, null, null],
        ["2026-01-01", null, 0, null],
        ["2026-02-01", null, null, null],
      ],
    });
    expect(
      prepare({ ...data, rows: [...data.rows, data.rows[0]] }, settings),
    ).toEqual({ kind: "issue", issue: "duplicate" });
  });
  it("stacks separate breakdowns and rejects ambiguous intersections", () => {
    const settings = infer("stacked_bar", columns);
    settings.mapping.measures = [{ name: "value" }];
    settings.mapping.series = { name: "region" };
    expect(prepare(data, settings)).toMatchObject({
      kind: "chart",
      series: [
        { values: [4, null, null] },
        { values: [null, 0, null] },
        { values: [null, null, null] },
      ],
    });
    expect(
      prepare({ ...data, rows: [...data.rows, data.rows[0]] }, settings),
    ).toEqual({ kind: "issue", issue: "duplicate" });
  });
  it("requires positive pie totals, available nonnegative values and at most seven slices", () => {
    const settings = infer("donut", columns);
    expect(prepare(data, settings)).toEqual({
      kind: "issue",
      issue: "pieValues",
    });
    expect(prepare({ columns, rows: [data.rows[1]] }, settings)).toEqual({
      kind: "issue",
      issue: "pieValues",
    });
    expect(
      prepare(
        {
          columns,
          rows: Array.from({ length: 8 }, (_, i) => [
            "2026-01-0" + (i + 1),
            "North",
            2,
            5,
          ]),
        },
        settings,
      ),
    ).toEqual({ kind: "issue", issue: "pieLimit" });
  });
  it("formats display data using locale and Tashkent without shifting database dates", () => {
    const format = { ...defaults("table").format, prefix: "$", decimals: 1 };
    expect(formatter("en-US", format)(1234.5)).toBe("$1,234.5");
    expect(formatter("ru-RU", format)(0)).toBe("$0,0");
    expect(formatter("uz-Latn-UZ", format)(1234.5)).toBe("$1\u00a0234,5");
    expect(dateLabel("2026-12-13T23:30:00Z", true, "ru-RU", "short")).toBe(
      "14.12.2026 04:30",
    );
    expect(dateLabel("2026-12-13", false, "en-US", "short")).toBe("13.12.2026");
  });
});
