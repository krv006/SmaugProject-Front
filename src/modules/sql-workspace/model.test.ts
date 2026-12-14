import { describe, expect, it } from "vitest";
import {
  qualifiedIdentifier,
  quoteIdentifier,
  runnable,
  sqlResultState,
} from "./model";
import type { ExecutionResult, SqlQuery } from "@/core/query";

describe("SQL workspace contracts", () => {
  it("quotes each metadata identifier using the active dialect", () => {
    expect(qualifiedIdentifier("postgres", "my.schema", 'ord"ers')).toBe(
      '"my.schema"."ord""ers"',
    );
    expect(qualifiedIdentifier("mysql", "a", "b`c")).toBe("`a`.`b``c`");
    expect(qualifiedIdentifier("mssql", "dbo", "x]y")).toBe("[dbo].[x]]y]");
    expect(qualifiedIdentifier("files", "", "uploaded")).toBe('"uploaded"');
    expect(quoteIdentifier("select", "postgres")).toBe('"select"');
  });
  it("keeps selection and full-query results distinct across editor and source changes", () => {
    const current = { data_source_id: "a", sql: "SELECT 1;\nSELECT 2" };
    const result: ExecutionResult<SqlQuery> = {
      query: { data_source_id: "a", sql: "SELECT 2" },
      selection: { editorText: current.sql },
      data: {
        execution_id: "id",
        cached: false,
        columns: [],
        rows: [],
        row_count: 0,
        truncated: false,
        duration_ms: 14,
        sql: null,
        suggested_viz: "table",
      },
    };
    expect(sqlResultState(result, current)).toBe("selection");
    expect(
      sqlResultState(result, { ...current, sql: "SELECT 3;\nSELECT 2" }),
    ).toBe("stale");
    expect(sqlResultState(result, { ...current, data_source_id: "b" })).toBe(
      "stale",
    );
    expect(
      sqlResultState(
        { ...result, query: current, selection: undefined },
        current,
      ),
    ).toBe("current");
  });
  it("accepts valid text without trying to parse SQL and enforces the documented length", () => {
    expect(
      runnable("/* ; */ WITH value AS (SELECT ';') SELECT * FROM value;"),
    ).toBe(true);
    expect(runnable(" ")).toBe(false);
    expect(runnable("x".repeat(100001))).toBe(false);
  });
});
