import { useMemo, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { X } from "lucide-react";
import {
  columnValues,
  HttpError,
  type ColumnOut,
  type TableOut,
  type TablePreviewOut,
} from "@/shared/api";
import { Button } from "@/shared/ui/button";
import { DataState, NullValue } from "@/shared/ui/feedback";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/shared/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import { cn } from "@/shared/lib/utils";
import { useExplorerLabels } from "./labels";
import { formatValue, previewLimit } from "./model";

export function Failure({
  error,
  title,
  retry,
  retryLabel,
  children,
}: {
  error: unknown;
  title: string;
  retry: () => void;
  retryLabel?: string;
  children?: ReactNode;
}) {
  const { t, l } = useExplorerLabels();
  const [copied, setCopied] = useState(false);
  const requestId = error instanceof HttpError ? error.requestId : undefined;
  return (
    <DataState state="error" title={title}>
      <div className="flex flex-wrap justify-center gap-2">
        <Button variant="outline" onClick={retry}>
          {retryLabel ?? t("retry")}
        </Button>
        {children}
      </div>
      {requestId && (
        <Button
          variant="ghost"
          className="max-w-full font-mono"
          onClick={() =>
            void navigator.clipboard
              ?.writeText(requestId)
              .then(() => setCopied(true))
              .catch(() => setCopied(false))
          }
        >
          <span className="truncate" title={requestId}>
            {copied ? l("copied") : l("request", { id: requestId })}
          </span>
        </Button>
      )}
    </DataState>
  );
}

export function Loading({ title }: { title: string }) {
  return (
    <div role="status" className="space-y-3 p-4">
      <span className="sr-only">{title}</span>
      {[1, 2, 3, 4, 5].map((row) => (
        <div
          key={row}
          className="h-8 animate-pulse rounded-md bg-muted motion-reduce:animate-none"
        />
      ))}
    </div>
  );
}

function useValues() {
  const { l, locale } = useExplorerLabels();
  const number = useMemo(
    () => new Intl.NumberFormat(locale, { maximumSignificantDigits: 21 }),
    [locale],
  );
  return (value: unknown, type: ColumnOut["semantic_type"]) => {
    if (value === null)
      return (
        <span className="rounded bg-muted px-1.5 py-0.5">
          <NullValue />
        </span>
      );
    const label =
      typeof value === "boolean"
        ? l(value ? "true" : "false")
        : formatValue(value, type, number);
    if (label === "")
      return (
        <span
          title={l("emptyString")}
          aria-label={l("emptyString")}
          className="font-mono text-muted-foreground"
        >
          ""
        </span>
      );
    return (
      <span className="block truncate" title={label}>
        {label}
      </span>
    );
  };
}

export function Preview({ data }: { data: TablePreviewOut }) {
  const { l } = useExplorerLabels();
  const value = useValues();
  const rows = data.rows.slice(0, previewLimit);
  const numeric = (column: ColumnOut) =>
    column.semantic_type === "number" || column.semantic_type === "id";
  const sticky = data.columns[0]?.is_pk;
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border bg-surface">
      <div
        tabIndex={0}
        role="region"
        aria-label={l("preview")}
        className="min-h-0 overflow-auto focus-visible:outline-ring"
      >
        <Table
          aria-label={l("preview")}
          density="compact"
          containerClassName="overflow-visible"
          className="min-w-max border-separate border-spacing-0"
        >
          <TableHeader className="sticky top-0 z-20 bg-muted">
            <TableRow>
              {data.columns.map((column, index) => (
                <TableHead
                  key={column.id}
                  scope="col"
                  className={cn(
                    "min-w-28 border-b border-r last:border-r-0",
                    numeric(column) && "text-right",
                    index === 0 && sticky && "sticky left-0 z-10 bg-muted",
                  )}
                >
                  <span
                    className="block max-w-56 truncate font-mono"
                    title={column.name}
                  >
                    {column.name}
                  </span>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, index) => (
              <TableRow key={index} className="group">
                {data.columns.map((column, ordinal) => (
                  <TableCell
                    key={column.id}
                    className={cn(
                      "border-b border-r last:border-r-0",
                      numeric(column) && "text-right font-mono tabular-nums",
                      ordinal === 0 &&
                        sticky &&
                        "sticky left-0 z-10 bg-surface group-hover:bg-muted",
                    )}
                  >
                    <div className="max-w-56">
                      {value(row[ordinal], column.semantic_type)}
                    </div>
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {rows.length === 0 && <DataState state="empty" title={l("empty")} />}
      <footer className="mt-auto shrink-0 border-t px-3 py-2 text-xs text-muted-foreground">
        {l("rows", { count: rows.length, limit: previewLimit })}
      </footer>
    </div>
  );
}

export function Columns({
  table,
  open,
}: {
  table: TableOut;
  open: (id: string) => void;
}) {
  const { l } = useExplorerLabels();
  return (
    <div className="min-h-0 overflow-auto rounded-lg border bg-surface">
      <Table
        aria-label={l("metadata")}
        density="compact"
        containerClassName="overflow-visible"
      >
        <TableHeader className="sticky top-0 z-10 bg-muted">
          <TableRow>
            {["#", l("name"), l("native"), l("semantic"), l("keys")].map(
              (label) => (
                <TableHead scope="col" key={label}>
                  {label}
                </TableHead>
              ),
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {table.columns.map((column) => (
            <TableRow key={column.id}>
              <TableCell className="font-mono tabular-nums text-muted-foreground">
                {column.position}
              </TableCell>
              <TableCell>
                <Button
                  variant="link"
                  className="h-auto min-h-0 max-w-64 p-0 font-mono"
                  onClick={() => open(column.id)}
                  title={column.name}
                >
                  <span className="truncate">{column.name}</span>
                </Button>
              </TableCell>
              <TableCell className="font-mono">{column.db_type}</TableCell>
              <TableCell>{l(column.semantic_type)}</TableCell>
              <TableCell>
                {column.is_pk && (
                  <span
                    className="mr-1 rounded bg-warning-bg px-1.5 text-warning"
                    title={l("pk")}
                  >
                    PK
                  </span>
                )}
                {column.fk_column_id && (
                  <span
                    className="rounded bg-info-bg px-1.5 text-info"
                    title={l("fk")}
                  >
                    FK
                  </span>
                )}
                {!column.is_pk && !column.fk_column_id && "—"}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function ColumnDrawer({
  column,
  scope,
  relationship,
  close,
  returnFocus,
}: {
  column: ColumnOut;
  scope: string[];
  relationship?: string;
  close: () => void;
  returnFocus: () => void;
}) {
  const { l, t } = useExplorerLabels();
  const value = useValues();
  const values = useQuery({
    queryKey: [...scope, "values", column.id],
    queryFn: ({ signal }) => columnValues(column.id, { signal }),
  });
  const denied =
    values.error instanceof HttpError &&
    [403, 404].includes(values.error.status ?? 0);
  const stats = ["null_count", "distinct_count", "min", "max"] as const;
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <SheetContent
        showCloseButton={false}
        className="inset-y-auto top-(--header-height) bottom-0 h-auto w-[340px] max-w-full gap-0 rounded-none"
        overlayClassName="bg-transparent"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          returnFocus();
        }}
      >
        <header className="flex items-start gap-2 border-b p-4">
          <div className="min-w-0 flex-1">
            <SheetTitle
              className="truncate font-mono"
              title={denied ? undefined : column.name}
            >
              {denied ? l("unavailable") : column.name}
            </SheetTitle>
            <SheetDescription>{l("metadata")}</SheetDescription>
          </div>
          <SheetClose asChild>
            <Button size="icon" variant="ghost" aria-label={t("close")}>
              <X />
            </Button>
          </SheetClose>
        </header>
        {denied ? (
          <DataState state="error" title={l("restricted")} />
        ) : (
          <>
            <dl className="grid grid-cols-2 gap-3 border-b p-4">
              <dt>{l("native")}</dt>
              <dd className="break-all font-mono">{column.db_type}</dd>
              <dt>{l("semantic")}</dt>
              <dd>{l(column.semantic_type)}</dd>
              {column.is_pk && (
                <>
                  <dt>{l("pk")}</dt>
                  <dd>PK</dd>
                </>
              )}
              {column.fk_column_id && (
                <>
                  <dt>{l("fk")}</dt>
                  <dd className="wrap-anywhere font-mono">
                    {relationship ?? l("unavailable")}
                  </dd>
                </>
              )}
            </dl>
            <section className="border-b p-4">
              <h3 className="section-title mb-2">{l("stats")}</h3>
              <dl className="grid grid-cols-2 gap-3">
                {stats.map((key) => (
                  <div key={key} className="min-w-0 rounded-md border p-2">
                    <dt className="text-muted-foreground">{l(key)}</dt>
                    <dd className="font-mono tabular-nums">
                      {column.stats[key] == null
                        ? "—"
                        : value(
                            column.stats[key],
                            key === "min" || key === "max"
                              ? column.semantic_type
                              : "number",
                          )}
                    </dd>
                  </div>
                ))}
              </dl>
              {Object.keys(column.stats).length === 0 && (
                <p className="mt-2 text-muted-foreground">{l("noScan")}</p>
              )}
            </section>
            <section className="p-4">
              <h3 className="section-title mb-2">{l("values")}</h3>
              {values.isPending ? (
                <Loading title={t("loading")} />
              ) : values.isError ? (
                <Failure
                  error={values.error}
                  title={l("valuesError")}
                  retry={() => void values.refetch()}
                />
              ) : values.data.values?.length ? (
                <ul className="max-h-64 overflow-auto rounded-md border">
                  {values.data.values.map((item, index) => (
                    <li
                      key={index}
                      className="border-b px-2 py-1.5 font-mono last:border-b-0"
                    >
                      {value(item, column.semantic_type)}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted-foreground">{l("noValues")}</p>
              )}
            </section>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
