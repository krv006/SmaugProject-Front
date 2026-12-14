import type { ResultColumn } from "@/shared/api";
import {
  defaults,
  type Field,
  type Settings,
  type Variant,
} from "../model/settings";

export const isDate = (type: ResultColumn["type"]) =>
  type === "date" || type === "datetime";
export const isDimension = (type: ResultColumn["type"]) =>
  ["string", "category", "id", "boolean", "date", "datetime"].includes(type);
export const isNumber = (type: ResultColumn["type"]) => type === "number";

// Array results have positional values and no backend field ID.
export function refs(columns: ResultColumn[]): Field[] {
  const counts = new Map<string, number>();
  for (const { name } of columns) counts.set(name, (counts.get(name) ?? 0) + 1);
  return columns.map(({ name }, index) =>
    counts.get(name) === 1 ? { name } : { name, index },
  );
}

export function resolve(columns: ResultColumn[], field?: Field): number {
  if (!field) return -1;
  if (field.index !== undefined)
    return columns[field.index]?.name === field.name ? field.index : -1;
  const index = columns.findIndex((column) => column.name === field.name);
  return !columns.slice(index + 1).some((column) => column.name === field.name)
    ? index
    : -1;
}

export function infer(variant: Variant, columns: ResultColumn[]): Settings {
  const settings = defaults(variant);
  if (variant === "table") return settings;
  const fields = refs(columns);
  const metrics = fields.filter((_, i) => isNumber(columns[i].type));
  const dimensions = fields.filter((_, i) => isDimension(columns[i].type));
  const date = fields.find((_, i) => isDate(columns[i].type));
  settings.mapping = {
    measures: metrics.slice(0, variant === "stacked_bar" ? 2 : 1),
    x:
      variant === "kpi"
        ? undefined
        : ["line", "area"].includes(variant)
          ? (date ?? dimensions[0])
          : dimensions[0],
    series:
      variant === "stacked_bar" && metrics.length === 1
        ? dimensions[1]
        : undefined,
    pivotColumn: variant === "pivot" ? dimensions[1] : undefined,
  };
  return settings;
}
