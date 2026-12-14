import type { ColumnOut, SchemaOut } from "@/shared/api";
import { formatAnalyticalDate as formatDate } from "@/shared/lib/format";
export { formatDate };

export const previewLimit = 100;

export type AnalysisContext = { source: string; table?: string };

export function analysisSearch(context: AnalysisContext) {
  const search = new URLSearchParams({ source: context.source });
  if (context.table) search.set("table", context.table);
  return "?" + search.toString();
}

export function filterSchema(schemas: SchemaOut[], term: string) {
  const search = term.trim().toLowerCase();
  if (!search) return schemas;
  return schemas.flatMap((schema) => {
    if (schema.name.toLowerCase().includes(search)) return [schema];
    const tables = schema.tables.filter((table) =>
      table.name.toLowerCase().includes(search),
    );
    return tables.length ? [{ ...schema, tables }] : [];
  });
}

export function formatValue(
  value: unknown,
  type: ColumnOut["semantic_type"],
  number: Intl.NumberFormat,
) {
  if (typeof value === "number")
    return type === "id" ? String(value) : number.format(value);
  if (typeof value === "string") {
    return type === "date" || type === "datetime"
      ? formatDate(value, type === "datetime")
      : value;
  }
  return JSON.stringify(value) ?? "—";
}
