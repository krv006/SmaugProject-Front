import { describe, expect, it } from "vitest";
import type { InspectOut } from "@/shared/api";
import {
  blank,
  columnError,
  draftError,
  initialColumns,
  inspectionSchema,
  signature,
  sizeLimit,
  toSheet,
  uploadError,
} from "./model";

const sample: InspectOut = {
  file_id: "upload",
  file_type: "xlsx",
  sheet: "Sales",
  sheets: ["Sales"],
  encoding: null,
  delimiter: null,
  header_row: 1,
  skip_rows: 0,
  columns: [
    {
      index: 0,
      name: "amount",
      source_name: "Amount",
      type: "number",
      date_format: null,
    },
  ],
  rows: [[0]],
};

describe("file import configuration", () => {
  it("validates the extension, empty files and size without reading data", () => {
    expect(uploadError(new File(["x"], "ledger.XLSX"))).toBeUndefined();
    expect(uploadError(new File(["x"], "ledger.xlsx.exe"))).toBe("extension");
    expect(uploadError(new File([], "empty.csv"))).toBe("emptyFile");
    const file = new File(["x"], "large.tsv");
    Object.defineProperty(file, "size", { value: sizeLimit * 1024 ** 2 + 1 });
    expect(uploadError(file)).toBe("tooLarge");
    expect(uploadError(file, "csv")).toBe("wrongType");
  });
  it("honors header and skip boundaries and keeps auto mappings null", () => {
    expect(
      inspectionSchema.safeParse({ header_row: 0, skip_rows: 100000 }).success,
    ).toBe(true);
    expect(
      inspectionSchema.safeParse({ header_row: 1001, skip_rows: 0 }).success,
    ).toBe(false);
    expect(toSheet("Sales", blank)).toEqual({
      sheet: "Sales",
      table_name: null,
      header_row: 1,
      skip_rows: 0,
      columns: null,
    });
  });
  it("detects duplicate names, removed columns and stale mapping signatures", () => {
    const columns = initialColumns(sample);
    expect(
      columnError([...columns, { ...columns[0], index: 1 }], columns[0]),
    ).toBe("duplicate");
    expect(draftError({ ...blank, columns, signature: "old" }, sample)).toBe(
      "changed",
    );
    expect(
      draftError(
        {
          ...blank,
          columns: [{ ...columns[0], skip: true }],
          signature: signature(sample),
        },
        sample,
      ),
    ).toBe("included");
    expect(draftError({ ...blank, table: "Mixed Case" }, sample)).toBe(
      "validName",
    );
  });
});
