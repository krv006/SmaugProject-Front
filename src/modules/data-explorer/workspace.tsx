import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CodeXml, Plus, RefreshCw, Settings, Table2 } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { canQuery, hasRole } from "@/core/auth";
import { external, sourceKey, useSync } from "@/modules/data-sources";
import { paths, restricted, type Navigation } from "@/modules/navigation";
import {
  HttpError,
  previewTable,
  readSchema,
  type DataSourceOut,
  type SchemaTreeOut,
  type TableOut,
} from "@/shared/api";
import { Alert, DataState } from "@/shared/ui/feedback";
import { Button } from "@/shared/ui/button";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/shared/ui/resizable";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { SchemaBrowserTree, SourcePicker } from "./browser";
import { ColumnDrawer, Columns, Failure, Loading, Preview } from "./content";
import { useExplorerLabels } from "./labels";
import { analysisSearch, formatDate } from "./model";

export function DataExplorer({ nav }: { nav: Navigation }) {
  const { user, sources } = nav;
  const { l, t } = useExplorerLabels();
  const [params, setParams] = useSearchParams();
  const requested = params.get("source");
  const allowed =
    sources.data?.filter((source) => canQuery(user, source, "builder")) ?? [];
  const source =
    requested === null
      ? allowed[0]
      : allowed.find((item) => item.id === requested);
  const chooseSource = (id: string) => setParams({ source: id });

  if (!hasRole(user, ["admin", "analyst"]))
    return <DataState state="error" title={t("forbidden")} />;
  if (sources.isPending) return <Loading title={t("loading")} />;
  if (sources.isError)
    return restricted(sources.error) ? (
      <DataState state="error" title={l("restricted")} />
    ) : (
      <Failure
        error={sources.error}
        title={t("loadFailed")}
        retry={() => void sources.refetch()}
      />
    );
  if (!allowed.length)
    return (
      <DataState state="empty" title={l("noSource")}>
        {hasRole(user, ["admin"]) && (
          <Button asChild>
            <Link to={paths.connect}>{t("connect")}</Link>
          </Button>
        )}
      </DataState>
    );
  if (!source)
    return (
      <div className="max-w-sm space-y-3 p-4">
        <SourcePicker sources={allowed} select={chooseSource} />
        <DataState state="error" title={l("restricted")} />
      </div>
    );
  return (
    <SourceWorkspace
      key={source.id}
      source={source}
      allowed={allowed}
      nav={nav}
      chooseSource={chooseSource}
    />
  );
}

function SyncControls({
  source,
  metadata,
  reload,
}: {
  source: DataSourceOut;
  metadata?: SchemaTreeOut;
  reload: () => void;
}) {
  const { l, t } = useExplorerLabels();
  const sync = useSync(source);
  const client = useQueryClient();
  const { id, sync_status } = source;
  const observedJob = sync.tracked;
  useEffect(() => {
    if (observedJob || sync_status !== "running") return;
    const timer = window.setInterval(
      () =>
        void client.refetchQueries({
          queryKey: ["data-sources"],
          type: "active",
        }),
      3000,
    );
    return () => window.clearInterval(timer);
  }, [client, observedJob, sync_status]);
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={sync.busy || !!sync.error}
          onClick={() => sync.start()}
        >
          <RefreshCw
            className={
              sync.busy ? "animate-spin motion-reduce:animate-none" : undefined
            }
          />
          {l("sync")}
        </Button>
        <Button size="sm" variant="ghost" asChild>
          <Link to={paths.source.replace(":id", encodeURIComponent(id))}>
            <Settings />
            {l("details")}
          </Link>
        </Button>
      </div>
      {sync.error && (
        <Failure error={sync.error} title={l("failed")} retry={sync.retry} />
      )}
      {!sync.error &&
        (sync.status === "queued" || sync.status === "running") && (
          <Alert tone="info">{l(sync.status)}</Alert>
        )}
      {!sync.error && sync.status === "failed" && (
        <Alert tone="warning">{l("failed")}</Alert>
      )}
      {(sync.busy || sync.status === "failed" || sync.error) &&
        metadata?.last_synced_at && (
          <p className="text-xs text-muted-foreground">
            {l("cached", { date: formatDate(metadata.last_synced_at, true) })}
          </p>
        )}
      {sync.status === "never" && (
        <Button size="sm" variant="ghost" onClick={reload}>
          {t("retry")}
        </Button>
      )}
    </>
  );
}

function SourceWorkspace({
  source,
  allowed,
  nav,
  chooseSource,
}: {
  source: DataSourceOut;
  allowed: DataSourceOut[];
  nav: Navigation;
  chooseSource: (id: string) => void;
}) {
  const { l, t } = useExplorerLabels();
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "columns" ? "columns" : "preview";
  const initialSchema = params.get("schema");
  const tableId = params.get("table");
  const [activeColumn, setActiveColumn] = useState<{
    table: string;
    column: string;
  }>();
  const opener = useRef<HTMLElement | null>(null);
  const admin = hasRole(nav.user, ["admin"]) && external(source);
  const scope = [...sourceKey(source.id), "explorer", nav.user.id];
  const syncedAt = useRef(source.last_synced_at);
  const schema = useQuery<SchemaTreeOut>({
    queryKey: [...scope, "schema"],
    queryFn: ({ signal }) => readSchema(source.id, { signal }),
  });
  const refetchSchema = schema.refetch;
  useEffect(() => {
    if (syncedAt.current === source.last_synced_at) return;
    syncedAt.current = source.last_synced_at;
    void refetchSchema({ cancelRefetch: false });
  }, [source.last_synced_at, refetchSchema]);
  const schemaDenied = restricted(schema.error);
  const metadata = schemaDenied ? undefined : schema.data;
  const schemas = metadata?.schemas;
  const table = useMemo(() => {
    for (const branch of schemas ?? []) {
      const match = branch.tables.find((item) => item.id === tableId);
      if (match) return match;
    }
    return undefined;
  }, [schemas, tableId]);
  const preview = useQuery({
    queryKey: [...scope, "preview", table?.id],
    enabled: !!table && tab === "preview",
    queryFn: ({ signal }) => previewTable(table!.id, { signal }),
  });
  const tableDenied = restricted(preview.error);
  const sourceDenied =
    preview.error instanceof HttpError && preview.error.status === 403;
  const denied = schemaDenied || sourceDenied;
  const refetchSources = nav.sources.refetch;
  useEffect(() => {
    if (sourceDenied) void refetchSources({ cancelRefetch: false });
    if (tableDenied) void refetchSchema({ cancelRefetch: false });
  }, [sourceDenied, tableDenied, refetchSources, refetchSchema]);
  const selected = tableDenied ? undefined : table;
  const visible = useMemo(() => {
    if (!tableDenied) return schemas;
    return schemas?.map((branch) =>
      table && branch.name === table.schema_name
        ? {
            ...branch,
            tables: branch.tables.filter((item) => item.id !== table.id),
          }
        : branch,
    );
  }, [schemas, tableDenied, table]);
  const column =
    selected?.id === activeColumn?.table
      ? selected?.columns.find((item) => item.id === activeColumn?.column)
      : undefined;

  function selectTable(next: TableOut) {
    setActiveColumn(undefined);
    setParams({ source: source.id, schema: next.schema_name, table: next.id });
  }
  function setTab(next: string) {
    const search = new URLSearchParams(params);
    if (next === "columns") search.set("tab", "columns");
    else search.delete("tab");
    setParams(search);
  }
  function openColumn(id: string) {
    if (!selected) return;
    opener.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    setActiveColumn({ table: selected.id, column: id });
  }
  let relationship: string | undefined;
  if (column?.fk_column_id) {
    for (const branch of schemas ?? []) {
      for (const entry of branch.tables) {
        const linked = entry.columns.find(
          (item) => item.id === column.fk_column_id,
        );
        if (linked)
          relationship = [branch.name, entry.name, linked.name].join(".");
      }
    }
  }

  return (
    <main
      data-density="compact"
      aria-label={t("explorer")}
      className="flex h-full min-h-0 min-w-0 overflow-hidden bg-background"
    >
      <ResizablePanelGroup className="min-w-0 flex-1">
        <ResizablePanel
          defaultSize="264px"
          minSize="240px"
          maxSize={column ? "240px" : "280px"}
          groupResizeBehavior="preserve-pixel-size"
        >
          <aside
            aria-label={l("schema")}
            className="flex h-full min-h-0 flex-col bg-surface"
          >
            <div className="shrink-0 border-b p-3">
              <h2 className="mb-2 text-xs font-semibold text-muted-foreground">
                {l("schema")}
              </h2>
              <SourcePicker
                sources={
                  denied
                    ? allowed.filter((item) => item.id !== source.id)
                    : allowed
                }
                source={denied ? undefined : source}
                tableCount={schemas?.reduce(
                  (total, branch) => total + branch.tables.length,
                  0,
                )}
                select={chooseSource}
              />
            </div>
            {schema.isPending ? (
              <Loading title={t("loading")} />
            ) : denied ? (
              <DataState state="error" title={l("restricted")} />
            ) : !visible && schema.isError ? (
              <Failure
                error={schema.error}
                title={l("schemaError")}
                retry={() => void schema.refetch()}
              />
            ) : visible?.length ? (
              <SchemaBrowserTree
                schemas={visible}
                initialSchema={initialSchema}
                selected={selected}
                select={selectTable}
                openColumn={openColumn}
              />
            ) : (
              <DataState
                state="empty"
                title={
                  metadata?.sync_status === "never"
                    ? l("never")
                    : l("emptySchema")
                }
              >
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void schema.refetch()}
                >
                  {t("retry")}
                </Button>
              </DataState>
            )}
          </aside>
        </ResizablePanel>
        <ResizableHandle aria-label={l("size")} />
        <ResizablePanel minSize="40%">
          <section className="flex h-full min-h-0 min-w-0 flex-col overflow-y-auto">
            <header className="shrink-0 space-y-2 border-b bg-surface px-5 py-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p
                    className="truncate text-xs text-muted-foreground"
                    title={denied ? undefined : source.name}
                  >
                    {denied ? t("explorer") : source.name}
                  </p>
                  <h1 className="page-title mt-1 flex items-center gap-2">
                    <Table2
                      aria-hidden
                      className="size-5 shrink-0 text-muted-foreground"
                    />
                    <span
                      className="truncate"
                      title={
                        selected
                          ? selected.schema_name + "." + selected.name
                          : undefined
                      }
                    >
                      {selected
                        ? selected.schema_name + "." + selected.name
                        : t("explorer")}
                    </span>
                  </h1>
                  {selected && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {l(selected.type)} · {l("readOnly")}
                    </p>
                  )}
                </div>
                {!denied && (
                  <div className="flex shrink-0 flex-wrap gap-2">
                    {canQuery(nav.user, source, "sql") && (
                      <Button size="sm" variant="outline" asChild>
                        <Link
                          to={paths.sql + analysisSearch({ source: source.id })}
                        >
                          <CodeXml />
                          {l("openSql")}
                        </Link>
                      </Button>
                    )}
                    {selected && (
                      <Button size="sm" asChild>
                        <Link
                          to={
                            paths.visual +
                            analysisSearch({
                              source: source.id,
                              table: selected.id,
                            })
                          }
                        >
                          <Plus />
                          {l("newQuestion")}
                        </Link>
                      </Button>
                    )}
                  </div>
                )}
              </div>
              {!denied && admin && (
                <SyncControls
                  source={source}
                  metadata={metadata}
                  reload={() => void schema.refetch()}
                />
              )}
              {metadata && schema.isError && (
                <Alert tone="warning">
                  {metadata.last_synced_at &&
                    l("cached", {
                      date: formatDate(metadata.last_synced_at, true),
                    })}
                  <Failure
                    error={schema.error}
                    title={l("schemaError")}
                    retry={() => void schema.refetch()}
                  />
                </Alert>
              )}
            </header>
            {!selected ? (
              <div className="p-5">
                {denied || tableDenied || (tableId && metadata && !table) ? (
                  <DataState state="error" title={l("restricted")}>
                    {(!denied || sourceDenied) && (
                      <Button
                        variant="outline"
                        onClick={() => {
                          if (tableDenied) void preview.refetch();
                          void schema.refetch();
                        }}
                      >
                        {t("retry")}
                      </Button>
                    )}
                  </DataState>
                ) : schema.isPending ? (
                  <Loading title={t("loading")} />
                ) : (
                  metadata && <DataState state="empty" title={l("select")} />
                )}
              </div>
            ) : (
              <Tabs
                value={tab}
                onValueChange={setTab}
                className="min-h-0 min-w-0 flex-1 gap-0"
              >
                <div className="shrink-0 border-b bg-surface px-4">
                  <TabsList variant="line" aria-label={l("metadata")}>
                    <TabsTrigger
                      value="preview"
                      className="flex-none whitespace-nowrap"
                    >
                      {l("preview")}
                    </TabsTrigger>
                    <TabsTrigger
                      value="columns"
                      className="flex-none whitespace-nowrap"
                    >
                      {l("columns")}
                    </TabsTrigger>
                  </TabsList>
                </div>
                <TabsContent
                  value="preview"
                  className="flex min-h-0 min-w-0 flex-col p-4 data-[state=inactive]:hidden"
                >
                  {preview.isPending ? (
                    <Loading title={t("loading")} />
                  ) : preview.isError ? (
                    <div className="rounded-lg border bg-surface">
                      <Failure
                        error={preview.error}
                        title={
                          preview.error instanceof HttpError &&
                          preview.error.code === "QUERY_TIMEOUT"
                            ? l("timeout")
                            : l("previewError")
                        }
                        retry={() => void preview.refetch()}
                        retryLabel={l("retryPreview")}
                      >
                        <Button
                          variant="ghost"
                          onClick={() => setTab("columns")}
                        >
                          {l("columns")}
                        </Button>
                      </Failure>
                    </div>
                  ) : (
                    <Preview data={preview.data} />
                  )}
                </TabsContent>
                <TabsContent
                  value="columns"
                  className="min-h-0 min-w-0 overflow-auto p-4 data-[state=inactive]:hidden"
                >
                  <Columns table={selected} open={openColumn} />
                </TabsContent>
              </Tabs>
            )}
          </section>
        </ResizablePanel>
      </ResizablePanelGroup>
      {column && <div aria-hidden className="w-[340px] shrink-0" />}
      {column && (
        <ColumnDrawer
          key={column.id}
          scope={scope}
          column={column}
          relationship={relationship}
          close={() => setActiveColumn(undefined)}
          returnFocus={() => opener.current?.focus()}
        />
      )}
    </main>
  );
}
