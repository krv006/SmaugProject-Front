import { z } from "zod";
import {
  HttpError,
  type FileOut,
  type FileType,
  type ImportColumn,
  type InspectOut,
  type SheetImport,
  type UserOut,
} from "@/shared/api";
import type { Word } from "./labels";

const configuredLimit = Number(import.meta.env.VITE_FILE_MAX_MB);
export const sizeLimit =
  Number.isSafeInteger(configuredLimit) && configuredLimit > 0
    ? configuredLimit
    : 200;
export const formats = ["csv", "tsv", "xlsx", "xls"] as const;
export const types = ["number", "text", "date", "datetime", "boolean"] as const;
export const dateFormats = ["DD.MM.YYYY", "YYYY-MM-DD", "MM/DD/YYYY"] as const;
export const encodings = [
  "utf-8",
  "windows-1251",
  "windows-1252",
  "iso-8859-1",
];
export const defaults = { header_row: 1, skip_rows: 0 };
export const inspectionSchema = z.object({
  header_row: z.number().int().min(0).max(1000),
  skip_rows: z.number().int().min(0).max(100000),
  delimiter: z.enum([",", ";", "\t", "|"]).optional(),
  encoding: z.string().max(40).optional(),
});
export type Inspection = z.infer<typeof inspectionSchema>;
export type Draft = {
  settings: Inspection;
  table: string;
  columns: ImportColumn[] | null;
  signature?: string;
};
export const blank: Draft = { settings: defaults, table: "", columns: null };
const savedColumn = z.object({
  index: z.number().int().min(0),
  name: z.string(),
  type: z.enum(types),
  date_format: z.enum(dateFormats).nullish(),
  skip: z.boolean().optional(),
});
export function savedDraft(file: FileOut): Draft {
  const { header_row, skip_rows, delimiter, encoding, columns } =
    file.import_options;
  const inspection = inspectionSchema.safeParse({
    header_row: header_row ?? 1,
    skip_rows: skip_rows ?? 0,
    delimiter: delimiter ?? undefined,
    encoding: encoding ?? undefined,
  });
  const mapping = z.array(savedColumn).safeParse(columns);
  return {
    settings: inspection.success ? inspection.data : defaults,
    table: file.table_name ?? "",
    columns: mapping.success ? mapping.data : null,
  };
}
export const filesKey = (user: string) => ["files", user];
export const fileKey = (user: string, id: string) => ["file", user, id];
export const jobLinksKey = (user: string, id: string) => [
  "file-jobs",
  user,
  id,
];

export function owned(user: UserOut, file: FileOut) {
  return (
    user.role === "admin" ||
    (user.role === "analyst" && file.uploaded_by === user.id)
  );
}
export const isExcel = (type: FileType) => type === "xlsx" || type === "xls";
export function uploadError(file: File, format?: FileType): Word | undefined {
  const extension = file.name.split(".").at(-1)?.toLowerCase();
  if (!file.name.includes(".") || !formats.some((item) => item === extension))
    return "extension";
  if (format && format !== extension) return "wrongType";
  if (!file.size) return "emptyFile";
  if (file.size > sizeLimit * 1024 * 1024) return "tooLarge";
}
export function errorWord(error: unknown): Word {
  if (!(error instanceof HttpError)) return "failure";
  if (error.status === 403 || error.status === 404) return "unavailable";
  if (error.status === 409) return "conflict";
  if (error.status === 413) return "tooLarge";
  if (error.code === "FILE_PARSE_ERROR") return "fileError";
  if (error.status === 422 || error.code === "VALIDATION_ERROR")
    return "invalid";
  return "failure";
}
export function strings(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}
export function initialColumns(data: InspectOut): ImportColumn[] {
  return data.columns.map((item) => ({
    index: item.index,
    name: item.name,
    type: item.type,
    date_format:
      dateFormats.find((format) => format === item.date_format) ?? null,
    skip: false,
  }));
}
export const signature = (data: InspectOut) =>
  JSON.stringify(
    data.columns.map((column) => [column.index, column.source_name]),
  );
const validName = (name: string) =>
  /^\p{L}[\p{L}\p{N}_]*$/u.test(name) &&
  name === name.toLowerCase() &&
  Array.from(name).length <= 63 &&
  !name.endsWith("_") &&
  !name.includes("__");
export function columnError(
  columns: ImportColumn[],
  column: ImportColumn,
): Word | undefined {
  if (!validName(column.name)) return "validName";
  if (
    !column.skip &&
    columns.filter((item) => !item.skip && item.name === column.name).length > 1
  )
    return "duplicate";
  if (
    !types.includes(column.type) ||
    (column.date_format && !dateFormats.includes(column.date_format))
  )
    return "invalid";
}
export function draftError(
  draft: Draft,
  sample?: InspectOut,
): Word | undefined {
  if (!sample) return "reinspect";
  if (!sample.columns.length || !sample.rows.length) return "emptySheet";
  if (draft.table && !validName(draft.table)) return "validName";
  if (draft.columns) {
    if (draft.signature !== signature(sample)) return "changed";
    if (!draft.columns.some((column) => !column.skip)) return "included";
    for (const column of draft.columns) {
      const error = columnError(draft.columns, column);
      if (error) return error;
    }
  }
}
export function toSheet(sheet: string | null, draft: Draft): SheetImport {
  return {
    sheet,
    header_row: draft.settings.header_row ?? 1,
    skip_rows: draft.settings.skip_rows ?? 0,
    table_name: draft.table || null,
    columns: draft.columns,
  };
}
export function fileSize(bytes: number, locale: string) {
  const units = ["B", "KiB", "MiB", "GiB"];
  const index = Math.min(
    3,
    Math.max(0, Math.floor(Math.log(bytes || 1) / Math.log(1024))),
  );
  return (
    new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(
      bytes / 1024 ** index,
    ) +
    " " +
    units[index]
  );
}
