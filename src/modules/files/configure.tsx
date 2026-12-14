import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Alert } from "@/shared/ui/feedback";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import type { ImportColumn, InspectOut } from "@/shared/api";
import { useFileLabels } from "./labels";
import {
  columnError,
  dateFormats,
  encodings,
  initialColumns,
  inspectionSchema,
  signature,
  types,
  type Draft,
  type Inspection,
} from "./model";

const selectStyle =
  "h-8 max-w-full rounded-md border border-input bg-surface px-2 text-sm focus-visible:outline-ring";

export function InspectionForm({
  settings,
  delimited,
  apply,
  onDirty,
}: {
  settings: Inspection;
  delimited: boolean;
  apply: (value: Inspection) => void;
  onDirty: (dirty: boolean) => void;
}) {
  const { l } = useFileLabels();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<Inspection>({
    resolver: zodResolver(inspectionSchema),
    defaultValues: settings,
  });
  useEffect(() => {
    onDirty(isDirty);
    return () => onDirty(false);
  }, [isDirty, onDirty]);
  return (
    <details className="rounded-lg border bg-surface p-3">
      <summary className="cursor-pointer font-medium">{l("advance")}</summary>
      <form
        className="mt-3 flex flex-wrap items-end gap-3"
        onSubmit={handleSubmit((values) => {
          apply(values);
          reset(values);
        })}
      >
        <label className="grid gap-1">
          {l("header")}
          <Input
            className="w-44"
            type="number"
            min={0}
            max={1000}
            aria-invalid={!!errors.header_row}
            {...register("header_row", { valueAsNumber: true })}
          />
        </label>
        <label className="grid gap-1">
          {l("skip")}
          <Input
            className="w-28"
            type="number"
            min={0}
            max={100000}
            aria-invalid={!!errors.skip_rows}
            {...register("skip_rows", { valueAsNumber: true })}
          />
        </label>
        {delimited && (
          <>
            <label className="grid gap-1">
              {l("delimiter")}
              <select
                className={selectStyle}
                {...register("delimiter", {
                  setValueAs: (value: string) => value || undefined,
                })}
              >
                <option value="">{l("auto")}</option>
                {[",", ";", "\t", "|"].map((value) => (
                  <option key={value} value={value}>
                    {value === "\t" ? l("tab") : value}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1">
              {l("encoding")}
              <select
                className={selectStyle}
                {...register("encoding", {
                  setValueAs: (value: string) => value || undefined,
                })}
              >
                <option value="">{l("auto")}</option>
                {encodings.map((encoding) => (
                  <option key={encoding}>{encoding}</option>
                ))}
              </select>
            </label>
          </>
        )}
        <Button type="submit" size="sm">
          {l("apply")}
        </Button>
        {Object.keys(errors).length > 0 && (
          <Alert tone="danger">{l("invalid")}</Alert>
        )}
      </form>
    </details>
  );
}

export function Mapping({
  draft,
  sample,
  update,
}: {
  draft: Draft;
  sample: InspectOut;
  update: (draft: Draft) => void;
}) {
  const { l } = useFileLabels();
  const columns = draft.columns;
  function write(next: ImportColumn[] | null) {
    update({ ...draft, columns: next, signature: signature(sample) });
  }
  function change(index: number, patch: Partial<ImportColumn>) {
    if (columns)
      write(
        columns.map((column) =>
          column.index === index ? { ...column, ...patch } : column,
        ),
      );
  }
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-end gap-4 rounded-lg border bg-surface p-3">
        <label className="grid gap-1">
          {l("tableName")}
          <Input
            value={draft.table}
            maxLength={63}
            placeholder={l("serverName")}
            className="min-w-52 font-mono"
            onChange={(event) =>
              update({ ...draft, table: event.target.value })
            }
          />
        </label>
        <label className="flex min-h-8 items-center gap-2">
          <input
            type="checkbox"
            className="size-4 accent-primary"
            checked={columns !== null}
            onChange={(event) =>
              write(event.target.checked ? initialColumns(sample) : null)
            }
          />
          {l("manual")}
        </label>
      </div>
      {columns && draft.signature !== signature(sample) ? (
        <Alert tone="warning">
          <p>{l("changed")}</p>
          <Button
            size="sm"
            variant="outline"
            onClick={() => write(initialColumns(sample))}
          >
            {l("reset")}
          </Button>
        </Alert>
      ) : (
        <div
          className="max-h-[335px] overflow-auto rounded-lg border bg-surface"
          tabIndex={0}
          aria-label={l("columns")}
          role="region"
        >
          <Table
            density="compact"
            containerClassName="overflow-visible"
            className="min-w-max"
          >
            <TableHeader className="sticky top-0 z-10 bg-muted">
              <TableRow>
                {(
                  [
                    "original",
                    "inferred",
                    "target",
                    "type",
                    "dateFormat",
                    "include",
                  ] as const
                ).map((item) => (
                  <TableHead key={item} scope="col">
                    {l(item)}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {sample.columns.map((source) => {
                const column = columns?.find(
                  (item) => item.index === source.index,
                );
                const invalid =
                  column && columns ? columnError(columns, column) : undefined;
                const date =
                  column &&
                  (column.type === "date" || column.type === "datetime");
                const label = source.source_name || source.name;
                return (
                  <TableRow key={source.index}>
                    <TableCell>
                      <span
                        className="block max-w-40 truncate font-mono"
                        title={label}
                      >
                        {label}
                      </span>
                    </TableCell>
                    <TableCell>{l(source.type)}</TableCell>
                    <TableCell>
                      {column ? (
                        <>
                          <Input
                            aria-label={l("target") + " · " + label}
                            aria-invalid={!!invalid}
                            className="h-8 w-40 font-mono"
                            value={column.name}
                            maxLength={63}
                            onChange={(event) =>
                              change(source.index, { name: event.target.value })
                            }
                          />
                          {invalid && (
                            <small
                              className="block max-w-40 text-danger"
                              role="alert"
                            >
                              {l(invalid)}
                            </small>
                          )}
                        </>
                      ) : (
                        <span
                          className="block max-w-40 truncate font-mono"
                          title={source.name}
                        >
                          {source.name}
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      {column ? (
                        <select
                          aria-label={l("type") + " · " + label}
                          className={selectStyle}
                          value={column.type}
                          onChange={(event) => {
                            const type = types.find(
                              (item) => item === event.target.value,
                            );
                            if (type)
                              change(source.index, {
                                type,
                                date_format:
                                  type === "date" || type === "datetime"
                                    ? column.date_format
                                    : null,
                              });
                          }}
                        >
                          {types.map((type) => (
                            <option key={type} value={type}>
                              {l(type)}
                            </option>
                          ))}
                        </select>
                      ) : (
                        l(source.type)
                      )}
                    </TableCell>
                    <TableCell>
                      {date ? (
                        <select
                          aria-label={l("dateFormat") + " · " + label}
                          className={selectStyle}
                          value={column.date_format ?? ""}
                          onChange={(event) =>
                            change(source.index, {
                              date_format:
                                dateFormats.find(
                                  (item) => item === event.target.value,
                                ) ?? null,
                            })
                          }
                        >
                          <option value="">{l("auto")}</option>
                          {dateFormats.map((format) => (
                            <option key={format}>{format}</option>
                          ))}
                        </select>
                      ) : (
                        (source.date_format ?? "—")
                      )}
                    </TableCell>
                    <TableCell>
                      {column ? (
                        <input
                          type="checkbox"
                          className="size-4 accent-primary"
                          aria-label={l("include") + " · " + label}
                          checked={!column.skip}
                          onChange={(event) =>
                            change(source.index, {
                              skip: !event.target.checked,
                            })
                          }
                        />
                      ) : (
                        "✓"
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </section>
  );
}
