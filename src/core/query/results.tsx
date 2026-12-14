import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Play, Table2 } from "lucide-react";
import { HttpError, type CompileRequest, type RunOut } from "@/shared/api";
import { formatAnalyticalDate } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { Alert, NullValue } from "@/shared/ui/feedback";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import { useLabels } from "./labels";

import type { AnalyticalQuery } from "./execution";
export type ExecutionResult<Q extends AnalyticalQuery = CompileRequest> = {
  query: Q;
  data: RunOut;
  selection?: { editorText: string };
};
export function Problem({
  error,
  retry,
  showCode = false,
  message: override,
}: {
  error: unknown;
  retry?: () => void;
  showCode?: boolean;
  message?: string;
}) {
  const { l, t } = useLabels();
  const http = error instanceof HttpError ? error : undefined;
  const denied = http?.status === 403 || http?.status === 404;
  const message = denied
    ? t("forbidden")
    : http?.details?.reason === "cancelled"
      ? l("cancelled")
      : http?.code === "QUERY_TIMEOUT"
        ? l("timeout")
        : http && !http.status
          ? l("transport")
          : http?.status === 422
            ? http.message
            : l("failed");
  return (
    <Alert tone={http?.details?.reason === "cancelled" ? "info" : "danger"}>
      <p className="wrap-anywhere">{override ?? message}</p>
      {showCode && http?.code && (
        <p className="mt-1 wrap-anywhere font-mono text-xs">{http.code}</p>
      )}
      {http?.requestId && (
        <p className="mt-1 wrap-anywhere font-mono text-xs">
          {l("request")} {http.requestId}
        </p>
      )}
      {retry && !denied && (
        <Button variant="outline" size="sm" className="mt-2" onClick={retry}>
          {t("retry")}
        </Button>
      )}
    </Alert>
  );
}

export function Elapsed({ started }: { started: number }) {
  const [now, setNow] = useState(started);
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const seconds = Math.max(0, Math.floor((now - started) / 1000));
  return (
    <span className="font-mono tabular-nums">
      {String(Math.floor(seconds / 60)).padStart(2, "0")}:
      {String(seconds % 60).padStart(2, "0")}
    </span>
  );
}

function display(value: unknown, type: string, number: Intl.NumberFormat) {
  if (value === null) return <NullValue />;
  if (value === "") return '""';
  if (typeof value === "number")
    return type === "id" ? String(value) : number.format(value);
  if (typeof value === "string")
    return type === "date" || type === "datetime"
      ? formatAnalyticalDate(value, type === "datetime")
      : value;
  return JSON.stringify(value) ?? "—";
}

type TableColumn = {
  index: number;
  label?: string;
  align?: "auto" | "left" | "center" | "right";
  render?: (value: unknown) => ReactNode;
  highlight?: (value: unknown) => boolean;
};

export function ResultTable({
  result,
  presentation,
  height,
}: {
  result: Pick<RunOut, "columns" | "rows">;
  presentation?: TableColumn[];
  height?: number;
}) {
  const columns =
    presentation ?? result.columns.map((_, index): TableColumn => ({ index }));
  const alignment = {
    auto: "",
    left: "text-left",
    center: "text-center",
    right: "text-right tabular-nums",
  };
  const { l, locale } = useLabels();
  const scroll = useRef<HTMLDivElement>(null);
  const number = useMemo(
    () => new Intl.NumberFormat(locale, { maximumFractionDigits: 12 }),
    [locale],
  );
  // All rows have a fixed height. Render only the visible rows while keeping native table semantics.
  // eslint-disable-next-line react-hooks/incompatible-library -- The virtualizer is consumed directly within a non-memoized table.
  const virtual = useVirtualizer({
    count: result.rows.length,
    getScrollElement: () => scroll.current,
    estimateSize: () => 32,
    overscan: 8,
    scrollMargin: 32,
  });
  const visible = virtual.getVirtualItems();
  const before = visible.length ? visible[0].start - 32 : 0;
  const after = visible.length
    ? virtual.getTotalSize() - (visible.at(-1)!.end - 32)
    : 0;
  const spacer = (height: number) =>
    height > 0 && (
      <tr aria-hidden>
        <td colSpan={columns.length} style={{ height, padding: 0 }} />
      </tr>
    );
  return (
    <div
      ref={scroll}
      style={height ? { maxHeight: height } : undefined}
      className="max-h-[420px] overflow-auto rounded-md border focus-visible:ring-2 focus-visible:ring-ring"
      tabIndex={0}
      role="region"
      aria-label={l("resultsTable")}
    >
      <Table
        density="compact"
        aria-rowcount={result.rows.length + 1}
        aria-label={l("results")}
        containerClassName="overflow-visible"
        className="min-w-max table-fixed"
      >
        <TableHeader className="sticky top-0 z-10 bg-muted">
          <TableRow className="h-8">
            {columns.map(({ index, label, align }) => {
              const col = result.columns[index];
              return (
                <TableHead
                  scope="col"
                  title={col.name}
                  key={index}
                  className={
                    "h-8 min-w-32 max-w-64 truncate font-mono " +
                    (align && align !== "auto"
                      ? alignment[align]
                      : col.type === "number"
                        ? "text-right"
                        : "")
                  }
                >
                  {label || col.name}
                </TableHead>
              );
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {spacer(before)}
          {visible.map((row) => (
            <TableRow
              key={row.index}
              aria-rowindex={row.index + 2}
              className="h-8"
            >
              {columns.map(({ index, align, render, highlight }) => {
                const col = result.columns[index];
                const raw = result.rows[row.index]?.[index];
                return (
                  <TableCell
                    key={index}
                    title={typeof raw === "string" ? raw : undefined}
                    className={
                      "h-8 max-w-64 truncate py-0 font-mono " +
                      (highlight?.(raw) ? "bg-warning/15 font-semibold " : "") +
                      (align && align !== "auto"
                        ? alignment[align]
                        : col.type === "number" || typeof raw === "number"
                          ? "text-right tabular-nums"
                          : "")
                    }
                  >
                    {render ? render(raw) : display(raw, col.type, number)}
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
          {spacer(after)}
        </TableBody>
      </Table>
    </div>
  );
}

export function ResultMetadata({
  data,
  context,
  children,
}: {
  data: RunOut;
  context?: string;
  children?: ReactNode;
}) {
  const { l, locale } = useLabels();
  return (
    <div className="flex flex-wrap items-center gap-3 text-muted-foreground tabular-nums">
      <h2 className="mr-1 font-semibold text-foreground">{l("results")}</h2>
      {context && (
        <span className="rounded-md border px-2 py-1">{context}</span>
      )}
      <span>
        {l("returned")} <b>{data.row_count.toLocaleString(locale)}</b>
      </span>
      <span>
        {data.duration_ms.toLocaleString(locale)} {l("ms")}
      </span>
      {data.cached && (
        <span className="rounded-md bg-muted px-2 py-1">{l("cached")}</span>
      )}
      {children}
    </div>
  );
}

export function Results({
  result,
  stale,
  run,
  busy,
  visualize,
  context,
  canRun = true,
}: {
  result?: ExecutionResult<AnalyticalQuery>;
  stale: boolean;
  run: () => void;
  busy: boolean;
  visualize: () => void;
  context?: string;
  canRun?: boolean;
}) {
  const { l } = useLabels();
  if (!result)
    return (
      !busy && (
        <div className="grid min-h-44 place-content-center justify-items-center gap-3 rounded-lg border border-dashed bg-surface">
          <Table2 className="size-6 text-primary" />
          <strong>{l("ready")}</strong>
          <Button size="sm" onClick={run} disabled={!canRun}>
            <Play />
            {l("run")}
          </Button>
        </div>
      )
    );
  const { data } = result;
  return (
    <section
      className="min-w-0 space-y-3 rounded-lg border bg-surface p-4"
      aria-label={l("results")}
    >
      <ResultMetadata data={data} context={context}>
        <Button
          variant="outline"
          size="sm"
          className="ml-auto"
          onClick={visualize}
          disabled={busy}
        >
          {l("visualize")}
        </Button>
      </ResultMetadata>
      {stale && (
        <Alert tone="warning">
          <p>{l("stale")}</p>
          <Button
            size="sm"
            variant="outline"
            className="mt-2"
            onClick={run}
            disabled={busy || !canRun}
          >
            {l("again")}
          </Button>
        </Alert>
      )}
      {data.truncated && <Alert tone="warning">{l("truncated")}</Alert>}
      {data.rows.length ? (
        <ResultTable key={data.execution_id} result={data} />
      ) : (
        <div className="grid min-h-28 place-items-center rounded-md border border-dashed text-muted-foreground">
          {l("emptyResults")}
        </div>
      )}
    </section>
  );
}
