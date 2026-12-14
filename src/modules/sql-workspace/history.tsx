import { useQuery } from "@tanstack/react-query";
import {
  queryHistory,
  type DataSourceOut,
  type ExecutionStatus,
} from "@/shared/api";
import { Problem } from "@/core/query";
import { formatAnalyticalDate } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from "@/shared/ui/sheet";
import { useLabels, type SqlWord } from "./labels";

const statusLabels: Record<ExecutionStatus, SqlWord> = {
  running: "runningStatus",
  success: "success",
  failed: "failedStatus",
  cancelled: "cancelledStatus",
  timeout: "timeoutStatus",
};
export const historyKey = (userId: string) => ["sql-history", userId] as const;
export function History({
  userId,
  sources,
  close,
  restore,
  disabled,
}: {
  userId: string;
  sources: DataSourceOut[];
  close: () => void;
  restore: (source: string, sql: string) => void;
  disabled: boolean;
}) {
  const { l, t, locale } = useLabels();
  const history = useQuery({
    queryKey: historyKey(userId),
    queryFn: async ({ signal }) => {
      const authorized = new Set(sources.map((source) => source.id));
      const entries = await queryHistory({ limit: 100 }, { signal });
      return entries
        .filter((entry) => entry.mode === "sql")
        .map((entry) => ({
          id: entry.id,
          data_source_id: entry.data_source_id,
          status: entry.status,
          started_at: entry.started_at,
          duration_ms: entry.duration_ms,
          row_count: entry.row_count,
          sql_text:
            entry.data_source_id && authorized.has(entry.data_source_id)
              ? entry.sql_text
              : null,
        }));
    },
    retry: false,
    gcTime: 0,
  });
  const entries = history.isSuccess ? history.data : [];
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <SheetContent className="w-full gap-0 overflow-hidden sm:max-w-[480px]">
        <div className="space-y-1 border-b p-5">
          <SheetTitle>{l("history")}</SheetTitle>
          <SheetDescription>{l("privateHistory")}</SheetDescription>
        </div>
        <div className="min-h-0 flex-1 space-y-3 overflow-auto p-4">
          {history.isPending ? (
            <p role="status">{t("loading")}</p>
          ) : history.isError ? (
            <Problem
              error={history.error}
              retry={() => void history.refetch()}
            />
          ) : !entries.length ? (
            <p className="text-muted-foreground">{l("noHistory")}</p>
          ) : (
            entries.map((entry) => {
              const source = sources.find(
                (item) => item.id === entry.data_source_id,
              );
              const sql = source ? entry.sql_text : null;
              return (
                <article
                  key={entry.id}
                  className="space-y-2 rounded-md border bg-surface p-3"
                >
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <strong
                      title={source?.name}
                      className="min-w-0 flex-1 truncate"
                    >
                      {source?.name ?? l("unavailable")}
                    </strong>
                    <span className="rounded bg-muted px-2 py-0.5 text-xs">
                      {l(statusLabels[entry.status])}
                    </span>
                  </div>
                  <p className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                    <time dateTime={entry.started_at}>
                      {formatAnalyticalDate(entry.started_at, true)}
                    </time>
                    {entry.duration_ms !== null && (
                      <span>
                        {entry.duration_ms.toLocaleString(locale)} {l("ms")}
                      </span>
                    )}
                    {entry.row_count !== null && (
                      <span>
                        {l("returned")} {entry.row_count.toLocaleString(locale)}
                      </span>
                    )}
                  </p>
                  {sql ? (
                    <>
                      <pre
                        className="max-h-36 overflow-auto rounded bg-muted p-2 font-mono text-xs"
                        tabIndex={0}
                      >
                        {sql}
                      </pre>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={disabled}
                        onClick={() => restore(source!.id, sql)}
                      >
                        {l("restore")}
                      </Button>
                    </>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      {l("hiddenSql")}
                    </p>
                  )}
                </article>
              );
            })
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
