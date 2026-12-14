import type { ResultColumn, RunOut } from "@/shared/api";
import { backendType, type Settings, type Variant } from "../model/settings";
import { infer, isDate, isDimension, isNumber, resolve } from "./fields";

export type Dataset = Pick<RunOut, "columns" | "rows">;
type Dimension = string | number | boolean | null;
export type Series = {
  id: string;
  label: Dimension;
  values: (number | null)[];
};
export type Issue =
  | "empty"
  | "missingField"
  | "noMeasure"
  | "dimension"
  | "kpiShape"
  | "duplicate"
  | "pieLimit"
  | "pieValues"
  | "pivotLimit"
  | "chartLimit"
  | "values"
  | "tableColumns"
  | "stackShape";
export type Prepared =
  | { kind: "issue"; issue: Issue }
  | { kind: "table" }
  | { kind: "kpi"; value: number | null; previous?: number | null }
  | { kind: "pivot"; columns: ResultColumn[]; rows: unknown[][] }
  | {
      kind: "chart";
      categories: Dimension[];
      series: Series[];
      date: boolean;
      time: boolean;
    };

const fail = (issue: Issue): Prepared => ({ kind: "issue", issue });
const numeric = (value: unknown): value is number | null =>
  value === null || (typeof value === "number" && Number.isFinite(value));
const dimension = (value: unknown): value is Dimension =>
  numeric(value) || typeof value === "string" || typeof value === "boolean";

export function prepare(
  { columns, rows }: Dataset,
  settings: Pick<Settings, "variant" | "mapping" | "table">,
): Prepared {
  if (!rows.length) return fail("empty");
  const { variant, mapping } = settings;
  if (variant === "table") {
    const selected = settings.table.map((item) => resolve(columns, item.field));
    if (selected.includes(-1) || new Set(selected).size !== selected.length)
      return fail("missingField");
    return columns.length > settings.table.filter((item) => item.hidden).length
      ? { kind: "table" }
      : fail("tableColumns");
  }
  const y = mapping.measures.map((field) => resolve(columns, field));
  const x = resolve(columns, mapping.x);
  const breakdown = resolve(
    columns,
    variant === "pivot" ? mapping.pivotColumn : mapping.series,
  );
  if (
    [
      mapping.x && x,
      (variant === "pivot" ? mapping.pivotColumn : mapping.series) && breakdown,
    ].includes(-1) ||
    y.includes(-1)
  )
    return fail("missingField");
  if (!y.length || y.some((index) => !isNumber(columns[index].type)))
    return fail("noMeasure");
  if (new Set(y).size !== y.length) return fail("duplicate");
  if (variant === "kpi") {
    const value = rows[0][y[0]];
    if (rows.length !== 1 || y.length !== 1 || !numeric(value))
      return fail("kpiShape");
    if (!mapping.comparison) return { kind: "kpi", value };
    const reference = resolve(columns, mapping.comparison);
    if (reference < 0) return fail("missingField");
    const previous = rows[0][reference];
    if (
      reference === y[0] ||
      !isNumber(columns[reference].type) ||
      !numeric(previous)
    )
      return fail("kpiShape");
    return { kind: "kpi", value, previous };
  }
  const pivot = variant === "pivot";
  const pie = variant === "pie" || variant === "donut";
  if (
    x < 0 ||
    !isDimension(columns[x].type) ||
    (pivot && breakdown < 0) ||
    (breakdown >= 0 &&
      (breakdown === x || !isDimension(columns[breakdown].type)))
  )
    return fail("dimension");
  if ((pivot || pie) && y.length !== 1) return fail("noMeasure");
  if (variant === "stacked_bar" && breakdown < 0 && y.length < 2)
    return fail("stackShape");
  if (pie && breakdown >= 0) return fail("dimension");

  const categories = new Map<Dimension, number>();
  const groups = new Map<
    string,
    { label: Dimension; values: Map<Dimension, number | null> }
  >();
  const date = isDate(columns[x].type);
  for (const row of rows) {
    const category = row[x];
    const group = breakdown < 0 ? null : row[breakdown];
    if (!dimension(category) || !dimension(group)) return fail("values");
    if (
      date &&
      category !== null &&
      (typeof category !== "string" || !Number.isFinite(dateOrder(category)))
    )
      return fail("values");
    if (!categories.has(category)) categories.set(category, categories.size);
    if (pie && categories.size > 7) return fail("pieLimit");
    for (const measure of y) {
      const value = row[measure];
      if (!numeric(value)) return fail("values");
      const id = JSON.stringify([
        group,
        columns[measure].name,
        mapping.measures[y.indexOf(measure)].index ?? null,
      ]);
      let series = groups.get(id);
      if (!series) {
        series = {
          label:
            breakdown < 0
              ? columns[measure].name
              : y.length > 1
                ? String(group ?? "NULL") + " · " + columns[measure].name
                : group,
          values: new Map(),
        };
        groups.set(id, series);
      }
      if (series.values.has(category)) return fail("duplicate");
      series.values.set(category, value);
    }
    if (pivot && (groups.size > 80 || categories.size * groups.size > 50_000))
      return fail("pivotLimit");
    if (!pivot && (groups.size > 32 || categories.size * groups.size > 15_000))
      return fail("chartLimit");
  }
  const keys = [...categories.keys()];
  if ((variant === "line" || variant === "area") && date)
    keys.sort((a, b) => dateOrder(a) - dateOrder(b));
  const series = [...groups].map(([id, entry]) => ({
    id,
    label: entry.label,
    values: keys.map((key) => entry.values.get(key) ?? null),
  }));
  if (variant === "stacked_bar" && series.length < 2) return fail("stackShape");
  if (
    pie &&
    (series[0].values.some((v) => v === null || v < 0) ||
      !Number.isFinite(
        series[0].values.reduce<number>((total, v) => total + (v ?? 0), 0),
      ) ||
      !series[0].values.some((v) => v !== null && v > 0))
  )
    return fail("pieValues");
  if (pivot)
    return {
      kind: "pivot",
      columns: [
        columns[x],
        ...series.map(({ label }) => ({
          name: String(label ?? "NULL"),
          type: "number" as const,
        })),
      ],
      rows: keys.map((key, i) => [
        key,
        ...series.map((entry) => entry.values[i]),
      ]),
    };
  return {
    kind: "chart",
    categories: keys,
    series,
    date,
    time: columns[x].type === "datetime",
  };
}

function dateOrder(value: Dimension) {
  if (typeof value !== "string") return Number.MAX_SAFE_INTEGER;
  const wall = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(
    value,
  );
  return Date.parse(wall ? value.replace(" ", "T") + "+05:00" : value);
}

export function suggest(data: Dataset, suggested?: string) {
  const candidate = (Object.keys(backendType) as Variant[]).find(
    (variant) => backendType[variant] === suggested,
  );
  const fallback: Variant[] = [
    ...(data.rows.length === 1 &&
    data.columns.filter((column) => isNumber(column.type)).length === 1
      ? ["kpi" as const]
      : []),
    ...(data.columns.some((column) => isDate(column.type))
      ? ["line" as const]
      : []),
    "vertical",
  ];
  for (const variant of new Set(
    candidate ? [candidate, ...fallback] : fallback,
  )) {
    const settings = infer(variant, data.columns);
    if (prepare(data, settings).kind !== "issue") return settings;
  }
  return infer("table", data.columns);
}
