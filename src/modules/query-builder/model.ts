import {
  AggFunc,
  FilterOp,
  GroupByStep,
  type Condition,
  type DataSourceOut,
  type QuerySpec,
  type ResultColumn,
  type SpecSource,
} from "@/shared/api";
import { z } from "zod";

const compare = ["eq", "ne", "gt", "gte", "lt", "lte", "between"] as const;
const text = ["eq", "ne", "in", "contains", "starts_with"] as const;
const dates = [
  ...compare,
  "last_days",
  "last_months",
  "this_month",
  "this_year",
] as const;
const matrix = {
  number: [...compare, "in"],
  id: [...compare, "in"],
  string: text,
  category: text,
  date: dates,
  datetime: dates,
  boolean: ["eq", "ne"],
  other: [],
} satisfies Record<ResultColumn["type"], readonly FilterOp[]>;

export const operators = (type: ResultColumn["type"]): FilterOp[] => [
  ...matrix[type],
  "is_null",
  "not_null",
];
export const valueless = (op: FilterOp) =>
  ["is_null", "not_null", "this_month", "this_year"].includes(op);
export const relative = (op: FilterOp) =>
  op === "last_days" || op === "last_months";
export const dated = (type: ResultColumn["type"]) =>
  type === "date" || type === "datetime";
export const median = (engine: DataSourceOut["engine"]) =>
  engine === "postgres" || engine === "files";
export function compatible(func: AggFunc, type: ResultColumn["type"]) {
  if (func === "sum" || func === "avg" || func === "median")
    return type === "number";
  if (func === "min" || func === "max")
    return type !== "boolean" && type !== "other";
  return true;
}

const name = z.string().min(1).max(255);
const condition = z.strictObject({
  column: name,
  op: z.enum(FilterOp),
  value: z.unknown().optional(),
});
export const limits = {
  columns: 200,
  filters: 20,
  aggregations: 10,
  group_by: 2,
  order_by: 5,
  limit: 10000,
} as const;
const shape = z.strictObject({
  source: z
    .strictObject({
      table_id: z.string().min(1).nullish(),
      question_id: z.string().min(1).nullish(),
    })
    .refine((s) => !!s.table_id !== !!s.question_id),
  columns: z.array(name).max(limits.columns).nullish(),
  filters: z
    .array(
      z.union([
        condition,
        z.strictObject({
          any_of: z.array(condition).min(1).max(limits.filters),
        }),
      ]),
    )
    .max(limits.filters)
    .optional(),
  aggregations: z
    .array(z.strictObject({ func: z.enum(AggFunc), column: name.nullish() }))
    .max(limits.aggregations)
    .optional(),
  group_by: z
    .array(
      z.strictObject({ column: name, step: z.enum(GroupByStep).nullish() }),
    )
    .max(limits.group_by)
    .optional(),
  order_by: z
    .array(
      z.strictObject({
        by: name,
        direction: z.enum(["asc", "desc"]).optional(),
      }),
    )
    .max(limits.order_by)
    .optional(),
  limit: z.number().int().min(1).max(limits.limit).nullish(),
}) satisfies z.ZodType<QuerySpec>;

export type Draft = Required<QuerySpec>;
export type Section = keyof Draft;
export function initialDraft(source: SpecSource, saved?: unknown): Draft {
  const parsed = shape.safeParse(saved);
  const spec = parsed.success ? parsed.data : null;
  return {
    source,
    columns: spec?.columns ?? null,
    filters: spec?.filters ?? [],
    aggregations: spec?.aggregations ?? [],
    group_by: spec?.group_by ?? [],
    order_by: spec?.order_by ?? [],
    limit: spec ? (spec.limit ?? null) : 1000,
  };
}
export const readableSpec = (value: unknown) => shape.safeParse(value);

export function outputNames(draft: Draft, fields: ResultColumn[]) {
  const summary = draft.aggregations.length || draft.group_by.length;
  const names = summary
    ? [
        ...draft.group_by.map((g) => g.column),
        ...draft.aggregations.map((a) =>
          a.column ? a.func + "_" + a.column : a.func,
        ),
      ]
    : (draft.columns ?? fields.map((c) => c.name));
  const taken = new Set<string>();
  return names.map((name) => {
    let candidate = name;
    for (let suffix = 2; taken.has(candidate.toLowerCase()); suffix++)
      candidate = name + "_" + suffix;
    taken.add(candidate.toLowerCase());
    return candidate;
  });
}

function scalar(value: unknown, type: ResultColumn["type"]) {
  if (type === "boolean") return typeof value === "boolean";
  if (type === "number")
    return (
      (typeof value === "number" && Number.isFinite(value)) ||
      (typeof value === "string" &&
        /^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(value) &&
        Number.isFinite(Number(value)))
    );
  if (type === "id")
    return (
      (typeof value === "string" && value.length > 0) ||
      (typeof value === "number" && Number.isSafeInteger(value))
    );
  if (typeof value !== "string") return false;
  if (!dated(type)) return true;
  const day = value.slice(0, 10);
  const timestamp = Date.parse(day + "T00:00:00Z");
  if (
    !Number.isFinite(timestamp) ||
    new Date(timestamp).toISOString().slice(0, 10) !== day
  )
    return false;
  return (
    value === day ||
    (type === "datetime" &&
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value) &&
      Number.isFinite(Date.parse(value)))
  );
}

function conditionValid(filter: Condition, field?: ResultColumn) {
  if (!field || !operators(field.type).includes(filter.op)) return false;
  if (valueless(filter.op)) return true;
  const { value, op } = filter;
  if (relative(op))
    return (
      typeof value === "number" &&
      Number.isInteger(value) &&
      value >= 1 &&
      value <= 3650
    );
  if (op === "contains" || op === "starts_with")
    return typeof value === "string" && value.length > 0;
  if (op === "between" || op === "in") {
    if (!Array.isArray(value) || !value.every((v) => scalar(v, field.type)))
      return false;
    if (op === "in") return value.length > 0;
    if (value.length !== 2) return false;
    if (dated(field.type))
      return Date.parse(String(value[0])) <= Date.parse(String(value[1]));
    return field.type !== "number" || Number(value[0]) <= Number(value[1]);
  }
  return scalar(value, field.type);
}

const sections = new Set<string>([
  "source",
  "columns",
  "filters",
  "aggregations",
  "group_by",
  "order_by",
  "limit",
]);
export function isSection(value: unknown): value is Section {
  return typeof value === "string" && sections.has(value);
}
export function serialize(
  draft: Draft,
  fields: ResultColumn[],
  engine: DataSourceOut["engine"],
) {
  const parsed = shape.safeParse(draft);
  const errors = new Set<Section>();
  if (!parsed.success) {
    for (const issue of parsed.error.issues)
      errors.add(isSection(issue.path[0]) ? issue.path[0] : "source");
    return { errors: [...errors] };
  }
  const field = (name: string) => fields.find((c) => c.name === name);
  const { columns, filters, aggregations, group_by, order_by } = draft;
  if (!fields.length) errors.add("source");
  if (
    columns &&
    (!columns.length ||
      columns.some((c) => !field(c)) ||
      aggregations.length ||
      group_by.length)
  )
    errors.add("columns");
  if (
    filters.some((f) =>
      ("any_of" in f ? f.any_of : [f]).some(
        (c) => !conditionValid(c, field(c.column)),
      ),
    )
  )
    errors.add("filters");
  if (
    aggregations.some(
      (a) =>
        (!a.column
          ? a.func !== "count"
          : !field(a.column) || !compatible(a.func, field(a.column)!.type)) ||
        (a.func === "median" && !median(engine)),
    )
  )
    errors.add("aggregations");
  if (
    group_by.some((g) => {
      const type = field(g.column)?.type;
      return !type || type === "other" || (!!g.step && !dated(type));
    })
  )
    errors.add("group_by");
  const outputs = outputNames(draft, fields);
  if (order_by.some((o) => !outputs.includes(o.by))) errors.add("order_by");
  if (errors.size) return { errors: [...errors] };
  const clean = (c: Condition): Condition => ({
    column: c.column,
    op: c.op,
    value: valueless(c.op) ? null : c.value,
  });
  const spec: QuerySpec = {
    ...parsed.data,
    filters: filters.map((f) =>
      "any_of" in f ? { any_of: f.any_of.map(clean) } : clean(f),
    ),
  };
  return { spec, errors: [] };
}
