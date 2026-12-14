import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  RefreshCw,
  Settings,
  Shield,
  Trash2,
  PlugZap,
} from "lucide-react";
import {
  readDataSource,
  readSchema,
  type SchemaTreeOut,
  testConnection,
  HttpError,
} from "@/shared/api";
import { Button } from "@/shared/ui/button";
import { Table } from "@/shared/ui/table";
import { useLabels } from "./labels";
import {
  stamp,
  external,
  initial,
  engineName,
  payload,
  type Source,
} from "./model";
import { useCheck, useSync, sourceKey, remember } from "./state";
import { Failure, Status, Mark, Feedback } from "./common";
import { Loading, type Manage } from "./list";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/shared/ui/dialog";

export function SavedTest({ s, close }: { s: Source; close: () => void }) {
  const { l } = useLabels();
  const client = useQueryClient();
  const [pending, setPending] = useState(true);
  const [error, setError] = useState<unknown>();
  const check = useCheck(s);
  const attempt = useRef<AbortController>();
  const run = useCallback(() => {
    if (attempt.current) return;
    const controller = new AbortController();
    attempt.current = controller;
    const { signal } = controller;
    setPending(true);
    setError(undefined);
    const { engine, host, port, database, username, options } = payload(
      initial(s.engine, s),
    );
    void testConnection(
      { data_source_id: s.id, engine, host, port, database, username, options },
      { signal },
    )
      .then((result) => {
        if (!signal.aborted) remember(client, s, result);
      })
      .catch((e: unknown) => {
        if (signal.aborted) return;
        if (e instanceof HttpError && e.code === "CONNECTION_FAILED")
          remember(client, s, { ok: false, read_only: false });
        setError(e);
      })
      .finally(() => {
        if (!signal.aborted) {
          attempt.current = undefined;
          setPending(false);
        }
      });
  }, [client, s]);
  useEffect(() => {
    const timer = setTimeout(run, 0);
    return () => {
      clearTimeout(timer);
      attempt.current?.abort();
    };
  }, [run]);
  return (
    <Dialog open onOpenChange={close}>
      <DialogContent>
        <DialogTitle>{l("test")}</DialogTitle>
        <DialogDescription className="wrap-anywhere">
          {s.name}
        </DialogDescription>
        {pending ? (
          <p role="status">{l("testing")}</p>
        ) : error ? (
          <Failure error={error} retry={run} />
        ) : (
          check && <Feedback result={check} />
        )}
        <DialogFooter>
          <Button variant="outline" onClick={close}>
            {l("cancel")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
export function SourceDetail({
  id,
  open,
  explorer,
}: { id: string; explorer: string } & Manage) {
  const { t } = useLabels();
  const q = useQuery({
    queryKey: sourceKey(id),
    queryFn: ({ signal }) => readDataSource(id, { signal }),
    staleTime: 0,
    refetchInterval: (q) =>
      !q.state.error && q.state.data?.sync_status === "running" ? 3000 : false,
  });
  if (
    q.isError &&
    (!q.data ||
      (q.error instanceof HttpError &&
        [403, 404].includes(q.error.status ?? 0)))
  )
    return <Failure error={q.error} retry={() => void q.refetch()} />;
  if (!q.data) return <Loading />;
  if (!external(q.data)) return <p role="alert">{t("forbidden")}</p>;
  return (
    <>
      {q.isError && <Failure error={q.error} retry={() => void q.refetch()} />}
      <Details s={q.data} open={open} explorer={explorer} />
    </>
  );
}
function Details({
  s,
  open,
  explorer,
}: { s: Source; explorer: string } & Manage) {
  const { l, t } = useLabels();
  const sync = useSync(s);
  const check = useCheck(s);
  const schema = useQuery<SchemaTreeOut>({
    queryKey: [...sourceKey(s.id), "schema", s.last_synced_at],
    placeholderData: (previous) =>
      previous?.data_source_id === s.id ? previous : undefined,
    queryFn: ({ signal }) => readSchema(s.id, { signal }),
  });
  const options = initial(s.engine, s);
  const restricted =
    schema.error instanceof HttpError &&
    [403, 404].includes(schema.error.status ?? 0);
  const rows = restricted ? undefined : schema.data?.schemas;
  const target = explorer + "?source=" + encodeURIComponent(s.id);
  return (
    <>
      <header className="flex flex-wrap items-center gap-3">
        <Mark engine={s.engine} />
        <h1 className="page-title min-w-0 wrap-anywhere">{s.name}</h1>
        <span className="text-secondary-text">{engineName(s.engine)}</span>
        <Status
          value={!check ? "untested" : check.ok ? "passed" : "rejected"}
        />
        <Button asChild className="ml-auto">
          <Link to={target}>
            {l("explore")}
            <ArrowUpRight />
          </Link>
        </Button>
      </header>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => open("test", s)}>
          <PlugZap />
          {l("test")}
        </Button>
        <Button variant="outline" onClick={() => open("edit", s)}>
          <Settings />
          {l("edit")}
        </Button>
        <Button variant="outline" onClick={() => open("grants", s)}>
          <Shield />
          {l("grants")}
        </Button>
        <Button
          variant="ghost"
          className="ml-auto text-danger"
          onClick={() => open("remove", s)}
        >
          <Trash2 />
          {l("remove")}
        </Button>
      </div>
      {check && <Feedback result={check} />}
      <div className="grid grid-cols-[3fr_2fr] gap-5">
        <section className="rounded-lg border bg-surface p-5">
          <h2 className="section-title mb-4">{l("config")}</h2>
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3">
            {(
              [
                "host",
                "port",
                "database",
                "username",
                "ssl",
                "timeout_seconds",
                "max_rows",
                "pool_size",
              ] as const
            ).map((k) => (
              <div key={k} className="contents">
                <dt className="text-secondary-text">{l(k)}</dt>
                <dd className="font-mono text-xs wrap-anywhere">
                  {k === "ssl" ? l(options.ssl_mode) : options[k]}
                </dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="space-y-5 rounded-lg border bg-surface p-5">
          <h2 className="section-title">{l("schema")}</h2>
          <Status value={sync.status} />
          <p className="text-secondary-text">
            {l("last")} ·{" "}
            <span className="tabular-nums">{stamp(s.last_synced_at)}</span>
          </p>
          {rows && (
            <p className="text-secondary-text">
              {l("schemas")} · {rows.length} / {l("tables")} + {l("views")} ·{" "}
              {rows.reduce((count, row) => count + row.tables.length, 0)}
            </p>
          )}
          {sync.busy && (
            <div role="status">
              <progress
                aria-label={l("schema")}
                className="w-full accent-primary"
                max={100}
                value={sync.progress || undefined}
              />
              {!!sync.progress && sync.progress + "%"}
            </div>
          )}
          {sync.error && <Failure error={sync.error} retry={sync.retry} />}
          <Button
            variant="outline"
            disabled={sync.busy}
            onClick={() => sync.start()}
          >
            <RefreshCw />
            {sync.status === "failed" ? t("retry") + " · " : ""}
            {l("sync")}
          </Button>
        </section>
      </div>
      <section className="overflow-hidden rounded-lg border bg-surface">
        <h2 className="section-title border-b p-5">
          {l("metadata")} {rows && "· " + rows.length}
        </h2>
        {schema.isError && (
          <Failure error={schema.error} retry={() => void schema.refetch()} />
        )}
        {schema.isPending ? (
          <Loading />
        ) : rows?.length ? (
          <Table className="text-left [&_td]:px-5 [&_th]:px-5">
            <thead className="h-9 bg-elevated text-xs text-secondary-text">
              <tr>
                <th>{l("schemas")}</th>
                <th>{l("tables")}</th>
                <th>{l("views")}</th>
                <th>{l("actions")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.name} className="h-11 border-t">
                  <td className="max-w-96 py-2 wrap-anywhere">
                    <details>
                      <summary className="cursor-pointer font-mono">
                        {row.name}
                      </summary>
                      {row.tables.map((table) => (
                        <p key={table.id} className="py-1 pl-4">
                          {table.name} ·{" "}
                          {l(table.type === "view" ? "views" : "tables")}{" "}
                          {table.row_estimate?.toLocaleString()}
                        </p>
                      ))}
                    </details>
                  </td>
                  <td>{row.tables.filter((x) => x.type === "table").length}</td>
                  <td>{row.tables.filter((x) => x.type === "view").length}</td>
                  <td>
                    <Link
                      className="text-primary hover:underline"
                      to={target + "&schema=" + encodeURIComponent(row.name)}
                    >
                      {l("explore")}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : (
          !schema.isError && (
            <p className="p-6 text-secondary-text">{l("noneYet")}</p>
          )
        )}
      </section>
    </>
  );
}
