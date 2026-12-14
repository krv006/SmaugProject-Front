import { HttpError, type SourceEngine } from "@/shared/api";
import type { ExecutionResult, SqlQuery } from "@/core/query";

export function quoteIdentifier(value: string, engine: SourceEngine) {
  if (engine === "mssql") return "[" + value.replaceAll("]", "]]") + "]";
  if (engine === "mysql") return "`" + value.replaceAll("`", "``") + "`";
  return '"' + value.replaceAll('"', '""') + '"';
}

export function qualifiedIdentifier(engine: SourceEngine, ...parts: string[]) {
  return parts
    .filter(Boolean)
    .map((part) => quoteIdentifier(part, engine))
    .join(".");
}

export const dialectNames: Record<SourceEngine, string> = {
  postgres: "PostgreSQL",
  mysql: "MySQL / MariaDB",
  mssql: "Microsoft SQL Server",
  files: "DuckDB",
};
export const maxSqlLength = 100_000;
export const runnable = (sql: string) =>
  !!sql.trim() && [...sql].length <= maxSqlLength;
export function sameSql(a: SqlQuery, b: SqlQuery) {
  return a.data_source_id === b.data_source_id && a.sql === b.sql;
}
export function sqlResultState(
  result: ExecutionResult<SqlQuery> | undefined,
  current: SqlQuery,
) {
  if (!result || sameSql(result.query, current)) return "current";
  return result.selection &&
    result.query.data_source_id === current.data_source_id &&
    current.sql === result.selection.editorText
    ? "selection"
    : "stale";
}

export function sqlErrorKind(error: unknown) {
  if (!(error instanceof HttpError)) return undefined;
  const detail =
    typeof error.details?.detail === "string" ? error.details.detail : "";
  if (error.code === "QUERY_NOT_ALLOWED")
    return detail ? "syntaxError" : "readOnlyError";
  if (error.code === "CONNECTION_FAILED") return "connectionError";
  if (error.code !== "QUERY_FAILED" || error.details?.reason === "cancelled")
    return undefined;
  // Driver diagnostics may include connection parameters or database identifiers.
  // Use only recognizable classifications and keep the diagnostic out of the UI.
  if (
    /undefinedtable|relation .* does not exist|no such table|invalid object name|table .* doesn't exist/i.test(
      detail,
    )
  )
    return "relationError";
  if (
    /undefinedcolumn|column .* does not exist|no such column|unknown column|invalid column name/i.test(
      detail,
    )
  )
    return "columnError";
  if (/syntax error|incorrect syntax|parser exception/i.test(detail))
    return "syntaxError";
  return undefined;
}
