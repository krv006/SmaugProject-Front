import { describe, expect, it } from "vitest";
import type { SchemaOut } from "@/shared/api";
import { analysisSearch, filterSchema, formatDate, formatValue } from "./model";

describe("Explorer presentation", () => {
  it("keeps matching parents and restores all objects on clear", () => {
    const tables = ["accounts", "orders"].map((name) => ({
      name,
      id: name,
      schema_name: "public",
      type: "table" as const,
      row_estimate: null,
      columns: [],
    }));
    const schemas: SchemaOut[] = [{ name: "public", tables }];
    expect(filterSchema(schemas, " ORD ")[0].tables).toEqual([tables[1]]);
    expect(filterSchema(schemas, "public")).toEqual(schemas);
    expect(filterSchema(schemas, "")).toBe(schemas);
  });
  it("keeps calendar dates and formats offset timestamps in Tashkent", () => {
    expect(formatDate("2026-12-12", false)).toBe("12.12.2026");
    expect(formatDate("2026-12-12T23:00:00Z", true)).toBe("13.12.2026 04:00");
    expect(formatDate("2026-12-12T23:00:00", true)).toBe("12.12.2026 23:00");
  });
  it("preserves zero, empty string and identifiers", () => {
    const number = new Intl.NumberFormat("en");
    expect(formatValue(0, "number", number)).toBe("0");
    expect(formatValue("", "string", number)).toBe("");
    expect(formatValue(1234, "id", number)).toBe("1234");
  });
  it("encodes validated analytical selections", () => {
    expect(analysisSearch({ source: "a+b", table: "c/d" })).toBe(
      "?source=a%2Bb&table=c%2Fd",
    );
  });
});
