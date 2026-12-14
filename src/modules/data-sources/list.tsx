import { useState, useEffect } from "react";
import { useQueries, useQueryClient } from "@tanstack/react-query";
import {
  Database,
  Ellipsis,
  Plus,
  Search,
  LoaderCircle,
  SearchX,
  RefreshCw,
  Settings,
  Shield,
  PlugZap,
  Trash2,
  ArrowUpRight,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/shared/ui/tooltip";
import { Table } from "@/shared/ui/table";
import { Skeleton } from "@/shared/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/shared/ui/dropdown-menu";
import { useLabels } from "./labels";
import { external, engineName, stamp, type Source } from "./model";
import { useSync, type Check } from "./state";
import { Failure, Mark, selectClass, Status } from "./common";
import type { UseQueryResult } from "@tanstack/react-query";
import type { DataSourceOut } from "@/shared/api";

export type Manage = {
  open: (action: "test" | "edit" | "grants" | "remove", s: Source) => void;
};
type Health = "passed" | "rejected" | "untested";
function Row({
  s,
  health,
  href,
  open,
}: { s: Source; health: Health; href: string } & Manage) {
  const { l } = useLabels();
  const sync = useSync(s);
  const host = s.host + (s.port ? ":" + s.port : "") + " / " + s.database;
  return (
    <>
      <tr className="h-11 border-b last:border-0 hover:bg-elevated">
        <td>
          <Tooltip>
            <TooltipTrigger asChild>
              <Link
                to={href}
                className="flex items-center gap-2 font-medium hover:text-primary"
              >
                <Mark engine={s.engine} />
                <span className="truncate">{s.name}</span>
              </Link>
            </TooltipTrigger>
            <TooltipContent className="max-w-96 wrap-anywhere">
              {s.name}
            </TooltipContent>
          </Tooltip>
        </td>
        <td className="text-xs text-secondary-text">{engineName(s.engine)}</td>
        <td>
          <Tooltip>
            <TooltipTrigger asChild>
              <span
                tabIndex={0}
                className="block truncate font-mono text-xs text-secondary-text"
              >
                {host}
              </span>
            </TooltipTrigger>
            <TooltipContent className="max-w-96 wrap-anywhere">
              {host}
            </TooltipContent>
          </Tooltip>
        </td>
        <td>
          <Status value={health} />
        </td>
        <td>
          <Status value={sync.status} />
        </td>
        <td className="font-mono text-xs whitespace-nowrap text-secondary-text">
          {stamp(s.last_synced_at)}
        </td>
        <td className="text-right">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={l("actions") + " · " + s.name}
              >
                <Ellipsis />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <Link to={href}>
                  <ArrowUpRight />
                  {l("details")}
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => open("test", s)}>
                <PlugZap />
                {l("test")}
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={sync.busy}
                onSelect={() => sync.start()}
              >
                <RefreshCw />
                {l("sync")}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => open("grants", s)}>
                <Shield />
                {l("grants")}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => open("edit", s)}>
                <Settings />
                {l("edit")}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                onSelect={() => open("remove", s)}
              >
                <Trash2 />
                {l("remove")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </td>
      </tr>
      {sync.error && (
        <tr>
          <td colSpan={7}>
            <Failure error={sync.error} retry={sync.retry} />
          </td>
        </tr>
      )}
    </>
  );
}
export function Loading() {
  const { t } = useLabels();
  return (
    <div
      role="status"
      aria-label={t("loading")}
      className="space-y-4 rounded-lg border bg-surface p-5"
    >
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className="h-7" />
      ))}
    </div>
  );
}
export function SourceList({
  sources,
  open,
  connect,
  url,
}: {
  sources: UseQueryResult<DataSourceOut[]>;
  connect: string;
  url: (id: string) => string;
} & Manage) {
  const { l, t } = useLabels();
  const [text, setText] = useState("");
  const [engine, setEngine] = useState("");
  const [health, setHealth] = useState("");
  const all = sources.data?.filter(external) ?? [];
  const client = useQueryClient();
  const running = all.some((s) => s.sync_status === "running");
  useEffect(() => {
    if (!running || sources.isError) return;
    const timer = setInterval(
      () =>
        void client.refetchQueries(
          { queryKey: ["data-sources"] },
          { cancelRefetch: false },
        ),
      3000,
    );
    return () => clearInterval(timer);
  }, [client, running, sources.isError]);
  const checks = useQueries({
    queries: all.map((s) => ({
      queryKey: ["connection", s.id],
      enabled: false,
      select: (data: Check & { version: string }) =>
        data.version === s.updated_at ? data : undefined,
    })),
  });
  const filtered = all
    .map((s, i) => {
      const check = checks[i].data;
      const state: Health = check
        ? check.ok
          ? "passed"
          : "rejected"
        : "untested";
      return { s, state };
    })
    .filter(
      ({ s, state }) =>
        (!engine || engine === s.engine) &&
        (!health || health === state) &&
        [s.name, s.host, s.database, engineName(s.engine)].some((x) =>
          x?.toLowerCase().includes(text.trim().toLowerCase()),
        ),
    );
  const add = (
    <Button asChild>
      <Link to={connect}>
        <Plus />
        {t("connect")}
      </Link>
    </Button>
  );
  return (
    <>
      <header className="flex items-center justify-between gap-4">
        <div>
          <h1 className="page-title">{t("sources")}</h1>
          <p className="mt-1 text-secondary-text">{l("intro")}</p>
        </div>
        {add}
      </header>
      {sources.isError ? (
        <Failure error={sources.error} retry={() => void sources.refetch()} />
      ) : sources.isPending ? (
        <Loading />
      ) : !all.length ? (
        <div className="flex flex-col items-center gap-4 rounded-lg border bg-surface py-24">
          <Database className="size-12 rounded-lg bg-elevated p-3 text-primary" />
          <h2 className="section-title">{l("empty")}</h2>
          {add}
        </div>
      ) : (
        <>
          <div className="flex items-center gap-3">
            <div className="relative w-80">
              <Search
                size={16}
                className="absolute top-2.5 left-3 text-muted-foreground"
              />
              <Input
                type="search"
                aria-label={l("search")}
                placeholder={l("search")}
                className="pl-9"
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </div>
            <select
              className={selectClass}
              aria-label={l("engine")}
              value={engine}
              onChange={(e) => setEngine(e.target.value)}
            >
              <option value="">{l("all")}</option>
              {(["postgres", "mysql", "mssql"] as const).map((k) => (
                <option key={k} value={k}>
                  {engineName(k)}
                </option>
              ))}
            </select>
            <select
              className={selectClass}
              aria-label={l("connection")}
              value={health}
              onChange={(e) => setHealth(e.target.value)}
            >
              <option value="">{l("statuses")}</option>
              {(["untested", "passed", "rejected"] as const).map((k) => (
                <option key={k} value={k}>
                  {l(k)}
                </option>
              ))}
            </select>
            <span
              role="status"
              className="ml-auto flex items-center gap-2 text-xs text-secondary-text"
            >
              {sources.isFetching && (
                <LoaderCircle className="size-4 animate-spin" />
              )}
              {t("sources")} · {filtered.length} / {all.length}
            </span>
          </div>
          {filtered.length ? (
            <Table
              containerClassName="rounded-lg border"
              className="table-fixed text-left text-[13px] [&_td]:px-2.5 [&_th]:px-2.5 [&_th]:font-medium"
            >
              <thead className="h-9 border-b bg-elevated text-xs text-secondary-text">
                <tr>
                  {(
                    [
                      "name",
                      "engine",
                      "host",
                      "connection",
                      "schema",
                      "last",
                      "actions",
                    ] as const
                  ).map((k, i) => (
                    <th
                      key={k}
                      style={{
                        width: ["18%", "12%", "17%", "14%", "15%", "15%", "9%"][
                          i
                        ],
                      }}
                    >
                      {k === "host" ? l("host") + " / " + l("database") : l(k)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(({ s, state }) => (
                  <Row
                    key={s.id}
                    s={s}
                    health={state}
                    open={open}
                    href={url(s.id)}
                  />
                ))}
              </tbody>
            </Table>
          ) : (
            <div className="grid justify-items-center gap-4 rounded-lg border bg-surface py-20">
              <SearchX />
              <h2 className="section-title">{l("noMatch")}</h2>
              <Button
                variant="outline"
                onClick={() => {
                  setText("");
                  setEngine("");
                  setHealth("");
                }}
              >
                {l("reset")}
              </Button>
            </div>
          )}
        </>
      )}
    </>
  );
}
