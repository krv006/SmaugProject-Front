import { useId, useRef, useState } from "react";
import { FileSpreadsheet, UploadCloud } from "lucide-react";
import { Link, generatePath } from "react-router-dom";
import { canQuery } from "@/core/auth";
import { analysisSearch } from "@/modules/data-explorer";
import { paths, type Navigation } from "@/modules/navigation";
import { HttpError, type FileOut, type InspectOut } from "@/shared/api";
import { Alert, DataState, NullValue } from "@/shared/ui/feedback";
import { Button } from "@/shared/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import { formatDate } from "@/modules/data-explorer";
import { useFileLabels, type Word } from "./labels";
import { errorWord, fileSize, sizeLimit, strings, uploadError } from "./model";

export const detailsPath = (id: string) => generatePath(paths.file, { id });

export function Problem({
  error,
  retry,
}: {
  error: unknown;
  retry?: () => void;
}) {
  const { l } = useFileLabels();
  return (
    <Alert tone="danger">
      <p>{l(errorWord(error))}</p>
      {error instanceof HttpError && error.requestId && (
        <p className="mt-1 wrap-anywhere font-mono text-xs">
          {l("request")} {error.requestId}
        </p>
      )}
      {retry && (
        <Button variant="outline" size="sm" className="mt-2" onClick={retry}>
          {l("retry")}
        </Button>
      )}
    </Alert>
  );
}

export function Loading() {
  const { t } = useFileLabels();
  return (
    <div className="space-y-3" role="status">
      <span className="sr-only">{t("loading")}</span>
      {[0, 1, 2, 3].map((item) => (
        <div
          key={item}
          className="h-9 animate-pulse rounded-md bg-muted motion-reduce:animate-none"
        />
      ))}
    </div>
  );
}

export function FilePicker({
  selected,
  select,
  busy,
  format,
}: {
  selected: File | null;
  select: (file: File | null) => void;
  busy: boolean;
  format?: FileOut["file_type"];
}) {
  const { l, locale } = useFileLabels();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<Word>();
  const [drag, setDrag] = useState(false);
  function choose(file?: File) {
    if (!file || busy) return;
    const invalid = uploadError(file, format);
    setError(invalid);
    if (!invalid) select(file);
    else select(null);
  }
  return (
    <div className="space-y-3">
      <div
        className={
          "grid justify-items-center gap-3 rounded-lg border border-dashed p-8 text-center " +
          (drag ? "border-primary bg-primary-subtle" : "bg-surface")
        }
        onDragOver={(event) => {
          event.preventDefault();
          if (!busy) setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDrag(false);
          choose(event.dataTransfer.files[0]);
        }}
      >
        <UploadCloud aria-hidden className="size-7 text-primary" />
        <strong>{l("drop")}</strong>
        <p id={id + "-hint"} className="text-muted-foreground">
          {format ? format.toUpperCase() : l("formats")} ·{" "}
          {l("limit", { size: sizeLimit })}
        </p>
        <input
          ref={input}
          hidden
          type="file"
          accept={format ? "." + format : ".csv,.tsv,.xlsx,.xls"}
          disabled={busy}
          onChange={(event) => {
            choose(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          aria-describedby={id + "-hint"}
          onClick={() => input.current?.click()}
        >
          {l(selected ? "chooseOther" : "choose")}
        </Button>
      </div>
      {selected && (
        <div className="flex min-w-0 items-center gap-2 rounded-md border bg-surface p-3">
          <FileSpreadsheet
            aria-hidden
            className="size-4 shrink-0 text-primary"
          />
          <span
            className="min-w-0 flex-1 truncate font-mono"
            title={selected.name}
          >
            {selected.name}
          </span>
          <span className="shrink-0 text-muted-foreground">
            {fileSize(selected.size, locale)}
          </span>
        </div>
      )}
      {error && <Alert tone="danger">{l(error)}</Alert>}
    </div>
  );
}

export function TransferProgress({ progress }: { progress?: number }) {
  const { l } = useFileLabels();
  const label = l(progress === 100 ? "verifying" : "sending");
  return (
    <div role="status" className="space-y-2">
      <p>
        {label}{" "}
        {progress !== undefined && (
          <span className="font-mono">{progress}%</span>
        )}
      </p>
      <progress
        className="h-2 w-full accent-primary"
        aria-label={label}
        max={100}
        value={progress}
      />
    </div>
  );
}

export function Status({
  status,
}: {
  status:
    | "uploaded"
    | "importing"
    | "ready"
    | "failed"
    | "queued"
    | "running"
    | "success";
}) {
  const { l } = useFileLabels();
  const tone =
    status === "ready" || status === "success"
      ? "bg-success-bg text-success"
      : status === "failed"
        ? "bg-danger-bg text-danger"
        : status === "uploaded"
          ? "bg-muted text-muted-foreground"
          : "bg-info-bg text-info";
  return (
    <span
      className={
        "inline-flex rounded-md px-2 py-0.5 text-xs font-medium " + tone
      }
    >
      {l(status)}
    </span>
  );
}

export function analysisTarget(
  nav: Navigation,
  file: Pick<FileOut, "table_id" | "status">,
) {
  const source =
    !nav.sources.isError &&
    nav.sources.data?.find((item) => item.engine === "files");
  if (
    !source ||
    !file.table_id ||
    file.status !== "ready" ||
    !canQuery(nav.user, source, "builder")
  )
    return null;
  return analysisSearch({ source: source.id, table: file.table_id });
}

export function AnalysisLinks({
  nav,
  file,
}: {
  nav: Navigation;
  file: Pick<FileOut, "table_id" | "status">;
}) {
  const { l } = useFileLabels();
  const search = analysisTarget(nav, file);
  if (!search) return null;
  return (
    <div className="flex flex-wrap gap-2">
      <Button asChild size="sm" variant="outline">
        <Link to={paths.explorer + search}>{l("explore")}</Link>
      </Button>
      <Button asChild size="sm" variant="outline">
        <Link to={paths.visual + search}>{l("question")}</Link>
      </Button>
    </div>
  );
}

export function Warnings({ warnings }: { warnings: FileOut["warnings"] }) {
  const { l, locale } = useFileLabels();
  if (!warnings.length) return null;
  const number = new Intl.NumberFormat(locale);
  return (
    <Alert tone="warning">
      <strong>{l("warnings")}</strong>
      <ul className="mt-1 list-inside list-disc">
        {warnings.map((warning, index) => {
          const { code, column, count, columns } = warning;
          const label =
            code === "values_not_parsed" ||
            code === "empty_columns_dropped" ||
            code === "extra_cells_ignored"
              ? l(code)
              : l("warnings");
          return (
            <li key={index} className="wrap-anywhere">
              {label}
              {typeof count === "number" && " · " + number.format(count)}
              {typeof column === "string" && " · " + column}
              {strings(columns).length > 0 &&
                " · " + strings(columns).join(", ")}
            </li>
          );
        })}
      </ul>
    </Alert>
  );
}

export function Sample({ data }: { data: InspectOut }) {
  const { l, locale } = useFileLabels();
  const rows = data.rows.slice(0, 100);
  const number = new Intl.NumberFormat(locale, {
    maximumSignificantDigits: 21,
  });
  return (
    <section className="min-w-0 overflow-hidden rounded-lg border bg-surface">
      <div
        className="max-h-[360px] overflow-auto"
        tabIndex={0}
        role="region"
        aria-label={l("preview")}
      >
        <Table
          aria-label={l("preview")}
          density="compact"
          containerClassName="overflow-visible"
          className="min-w-max"
        >
          <TableHeader className="sticky top-0 z-10 bg-muted">
            <TableRow>
              {data.columns.map((column) => (
                <TableHead
                  key={column.index}
                  scope="col"
                  className={
                    column.type === "number" ? "text-right" : undefined
                  }
                >
                  <span
                    className="block max-w-56 truncate font-mono"
                    title={column.source_name}
                  >
                    {column.source_name || column.name}
                  </span>
                  <small className="text-muted-foreground">
                    {l(column.type)}
                  </small>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, index) => (
              <TableRow key={index}>
                {data.columns.map((column, ordinal) => {
                  const value = row[ordinal];
                  const text =
                    typeof value === "number"
                      ? number.format(value)
                      : typeof value === "boolean"
                        ? l(value ? "true" : "false")
                        : typeof value === "string"
                          ? /^\d{4}-\d{2}-\d{2}/.test(value) &&
                            (column.type === "date" ||
                              column.type === "datetime")
                            ? formatDate(value, column.type === "datetime")
                            : value
                          : (JSON.stringify(value) ?? "—");
                  return (
                    <TableCell
                      key={column.index}
                      className={
                        column.type === "number"
                          ? "text-right font-mono tabular-nums"
                          : undefined
                      }
                    >
                      {value === null ? (
                        <NullValue />
                      ) : value === "" ? (
                        <span aria-label={l("blank")} className="font-mono">
                          ""
                        </span>
                      ) : (
                        <span className="block max-w-56 truncate" title={text}>
                          {text}
                        </span>
                      )}
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {!rows.length && <DataState state="empty" title={l("emptySheet")} />}
      <p className="border-t px-3 py-2 text-xs text-muted-foreground">
        {l("sample", { count: rows.length })}
      </p>
    </section>
  );
}
