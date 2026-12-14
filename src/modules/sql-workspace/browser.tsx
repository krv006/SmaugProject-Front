import { useMemo, useState } from "react";
import {
  ChevronRight,
  Database,
  Folder,
  KeyRound,
  Link2,
  Plus,
  Table2,
} from "lucide-react";
import { HttpError, type DataSourceOut, type SchemaOut } from "@/shared/api";
import { Problem } from "@/core/query";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { useLabels } from "./labels";
import { dialectNames, qualifiedIdentifier } from "./model";

export function SourcePicker({
  source,
  sources,
  choose,
  disabled,
}: {
  source?: DataSourceOut;
  sources: DataSourceOut[];
  choose: (id: string) => void;
  disabled?: boolean;
}) {
  const { l } = useLabels();
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const needle = term.trim().toLowerCase();
  const items = sources.filter((s) =>
    (s.name + " " + dialectNames[s.engine]).toLowerCase().includes(needle),
  );
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          disabled={disabled}
          className="max-w-64 justify-start"
          aria-label={l("chooseSource")}
          title={source?.name}
        >
          <Database />
          <span className="truncate">{source?.name ?? l("chooseSource")}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 space-y-2 p-2">
        <Input
          aria-label={l("searchSources")}
          placeholder={l("searchSources")}
          value={term}
          onChange={(event) => setTerm(event.target.value)}
        />
        <div className="max-h-64 overflow-auto">
          {items.length ? (
            items.map((item) => (
              <Button
                key={item.id}
                variant={item.id === source?.id ? "secondary" : "ghost"}
                onClick={() => {
                  choose(item.id);
                  setOpen(false);
                }}
                className="h-auto w-full justify-start py-2 text-left"
                title={item.name}
              >
                <Database className="shrink-0" />
                <span className="grid min-w-0">
                  <span className="truncate">{item.name}</span>
                  <small className="text-muted-foreground">
                    {dialectNames[item.engine]}
                  </small>
                </span>
              </Button>
            ))
          ) : (
            <p className="p-2 text-muted-foreground">{l("noSource")}</p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function SchemaBrowser({
  source,
  schemas,
  pending,
  error,
  retry,
  insert,
  collapse,
}: {
  source?: DataSourceOut;
  schemas: SchemaOut[];
  pending: boolean;
  error?: unknown;
  retry: () => void;
  insert: (value: string) => void;
  collapse: () => void;
}) {
  const { l, t } = useLabels();
  const [search, setSearch] = useState("");
  const needle = search.trim().toLowerCase();
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const matches = useMemo(
    () =>
      schemas.flatMap((group) => {
        const schemaMatches = group.name.toLowerCase().includes(needle);
        const tables = group.tables.flatMap((table) => {
          if (schemaMatches || table.name.toLowerCase().includes(needle))
            return [table];
          const columns = table.columns.filter((c) =>
            c.name.toLowerCase().includes(needle),
          );
          return columns.length ? [{ ...table, columns }] : [];
        });
        return tables.length ? [{ ...group, tables }] : [];
      }),
    [schemas, needle],
  );
  const toggle = (
    set: Set<string>,
    key: string,
    setState: (value: Set<string>) => void,
  ) => {
    const next = new Set(set);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setState(next);
  };
  const restricted =
    error instanceof HttpError &&
    (error.status === 403 || error.status === 404);
  const dialect = source?.engine;
  return (
    <aside
      aria-label={l("schema")}
      className="flex h-full min-w-0 flex-col overflow-hidden bg-surface"
    >
      <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
        <h2 className="truncate font-semibold">{l("schema")}</h2>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={l("closeSchema")}
          onClick={collapse}
        >
          <ChevronRight className="rotate-180" />
        </Button>
      </div>
      <div className="px-2 py-2">
        <Input
          className="h-8"
          aria-label={l("searchSchema")}
          title={l("searchSchema")}
          placeholder={l("searchSchema")}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      <div className="min-h-0 flex-1 overflow-auto px-2 pb-3">
        {!source ? (
          <p className="p-2 text-muted-foreground">{l("chooseSource")}</p>
        ) : pending ? (
          <p className="p-2" role="status">
            {t("loading")}
          </p>
        ) : error ? (
          <Problem error={error} retry={restricted ? undefined : retry} />
        ) : !matches.length ? (
          <p className="p-2 text-muted-foreground">{l("emptySchema")}</p>
        ) : (
          <ul className="space-y-1">
            {matches.map((group) => {
              const opened = !closed.has(group.name);
              return (
                <li key={group.name}>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-expanded={opened}
                    title={group.name}
                    onClick={() => toggle(closed, group.name, setClosed)}
                    className="w-full justify-start"
                  >
                    <ChevronRight className={opened ? "rotate-90" : ""} />
                    <Folder />
                    <span className="truncate font-mono">
                      {group.name || l("schema")}
                    </span>
                  </Button>
                  {opened && (
                    <ul className="ml-2 border-l pl-1">
                      {group.tables.map((table) => {
                        const opened =
                          expanded.has(table.id) ||
                          (needle &&
                            table.columns.some((c) =>
                              c.name.toLowerCase().includes(needle),
                            ));
                        const identifier = qualifiedIdentifier(
                          dialect!,
                          group.name,
                          table.name,
                        );
                        return (
                          <li key={table.id}>
                            <div className="flex min-w-0 items-center">
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-expanded={!!opened}
                                aria-label={l("columns") + " " + table.name}
                                onClick={() =>
                                  toggle(expanded, table.id, setExpanded)
                                }
                              >
                                <ChevronRight
                                  className={opened ? "rotate-90" : ""}
                                />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="min-w-0 flex-1 justify-start px-1"
                                title={identifier}
                                onClick={() => insert(identifier)}
                              >
                                <Table2 />
                                <span className="truncate font-mono">
                                  {table.name}
                                </span>
                                <span className="ml-auto shrink-0 text-[10px] text-muted-foreground">
                                  {l(table.type)}
                                </span>
                              </Button>
                            </div>
                            {opened && (
                              <ul className="ml-4 border-l pl-1">
                                {table.columns.map((field) => {
                                  const identifier = qualifiedIdentifier(
                                    dialect!,
                                    table.name,
                                    field.name,
                                  );
                                  return (
                                    <li key={field.id}>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-auto w-full justify-start px-1 py-1 text-left"
                                        onClick={() => insert(identifier)}
                                        title={
                                          identifier +
                                          " · " +
                                          field.db_type +
                                          " · " +
                                          field.semantic_type
                                        }
                                      >
                                        {field.is_pk ? (
                                          <KeyRound aria-label="PK" />
                                        ) : field.fk_column_id ? (
                                          <Link2 aria-label="FK" />
                                        ) : (
                                          <Plus className="size-3 opacity-40" />
                                        )}
                                        <span className="grid min-w-0">
                                          <span className="truncate font-mono">
                                            {field.name}
                                          </span>
                                          <span className="truncate text-[10px] text-muted-foreground">
                                            {field.db_type} ·{" "}
                                            {field.semantic_type}
                                          </span>
                                        </span>
                                      </Button>
                                    </li>
                                  );
                                })}
                              </ul>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
}
