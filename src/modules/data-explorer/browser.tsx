import { useMemo, useState } from "react";
import {
  ChevronRight,
  Database,
  Eye,
  Folder,
  Search,
  Table2,
  X,
} from "lucide-react";
import type { DataSourceOut, SchemaOut, TableOut } from "@/shared/api";
import { Button } from "@/shared/ui/button";
import { DataState } from "@/shared/ui/feedback";
import { Input } from "@/shared/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { cn } from "@/shared/lib/utils";
import { useExplorerLabels } from "./labels";
import { filterSchema } from "./model";

const engines = {
  postgres: "PostgreSQL",
  mysql: "MySQL / MariaDB",
  mssql: "MSSQL",
};

export function SourcePicker({
  sources,
  source,
  tableCount,
  select,
}: {
  sources: DataSourceOut[];
  source?: DataSourceOut;
  tableCount?: number;
  select: (id: string) => void;
}) {
  const { l } = useExplorerLabels();
  return (
    <Select value={source?.id ?? ""} onValueChange={select}>
      <SelectTrigger
        aria-label={l("source")}
        size="sm"
        className="w-full min-w-0"
        title={source?.name}
      >
        <Database aria-hidden />
        <span className="min-w-0 flex-1 truncate text-left">
          <SelectValue placeholder={l("selectSource")}>
            {source?.name}
          </SelectValue>
        </span>
      </SelectTrigger>
      <SelectContent position="popper" align="start" className="w-64">
        {sources.map((item) => (
          <SelectItem value={item.id} key={item.id} textValue={item.name}>
            <span className="block min-w-0">
              <span className="block max-w-48 truncate" title={item.name}>
                {item.name}
              </span>
              <small className="block text-muted-foreground">
                {item.engine === "files" ? l("files") : engines[item.engine]} ·{" "}
                {l(item.sync_status === "ok" ? "healthy" : item.sync_status)}
                {item.id === source?.id && tableCount !== undefined
                  ? " · " + l("objectCount", { count: tableCount })
                  : ""}
              </small>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function Match({ name, term }: { name: string; term: string }) {
  const start = term ? name.toLowerCase().indexOf(term) : -1;
  if (start < 0) return name;
  const end = start + term.length;
  return (
    <>
      {name.slice(0, start)}
      <mark className="bg-warning-bg text-foreground">
        {name.slice(start, end)}
      </mark>
      {name.slice(end)}
    </>
  );
}

export function SchemaBrowserTree({
  schemas,
  initialSchema,
  selected,
  select,
  openColumn,
}: {
  schemas: SchemaOut[];
  initialSchema?: string | null;
  selected?: TableOut;
  select: (table: TableOut) => void;
  openColumn: (column: string) => void;
}) {
  const { l } = useExplorerLabels();
  const [search, setSearch] = useState("");
  const [allColumnsFor, setAllColumnsFor] = useState<string>();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const term = search.trim().toLowerCase();
  const visible = useMemo(() => filterSchema(schemas, term), [schemas, term]);
  return (
    <>
      <div className="relative mx-3 mt-3">
        <Search
          aria-hidden
          className="pointer-events-none absolute top-2 left-2 size-4 text-muted-foreground"
        />
        <Input
          aria-label={l("search")}
          placeholder={l("searchShort")}
          value={search}
          className="h-8 min-h-8 pr-8 pl-8"
          onChange={(event) => setSearch(event.target.value)}
        />
        {search && (
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-0 right-0 size-8"
            aria-label={l("clear")}
            onClick={() => setSearch("")}
          >
            <X />
          </Button>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-auto px-2 py-3">
        {visible.length === 0 ? (
          <DataState state="empty" title={l("noMatch")}>
            <Button variant="outline" onClick={() => setSearch("")}>
              {l("clear")}
            </Button>
          </DataState>
        ) : (
          <ul className="space-y-0.5">
            {visible.map((schema, index) => {
              const open =
                !!term ||
                (expanded[schema.name] ??
                  (schema.name === (selected?.schema_name ?? initialSchema) ||
                    (!selected && !initialSchema && index === 0)));
              return (
                <li key={schema.name}>
                  <Button
                    variant="ghost"
                    aria-expanded={open}
                    title={schema.name}
                    className="h-7 min-h-7 w-full justify-start gap-1.5 px-1.5 font-mono text-xs"
                    onClick={() => {
                      if (!term)
                        setExpanded((previous) => ({
                          ...previous,
                          [schema.name]: !open,
                        }));
                    }}
                    aria-disabled={!!term}
                  >
                    <ChevronRight
                      aria-hidden
                      className={cn(
                        "size-4 text-muted-foreground",
                        open && "rotate-90",
                      )}
                    />
                    <Folder
                      aria-hidden
                      className="size-4 text-muted-foreground"
                    />
                    <span className="min-w-0 flex-1 truncate text-left">
                      <Match name={schema.name} term={term} />
                    </span>
                    <span className="text-muted-foreground">
                      {schema.tables.length}
                    </span>
                  </Button>
                  {open && (
                    <ul className="ml-3 border-l pl-1.5">
                      {schema.tables.map((table) => (
                        <li key={table.id}>
                          <Button
                            variant="ghost"
                            aria-current={
                              table.id === selected?.id ? "true" : undefined
                            }
                            title={table.name}
                            className="h-7 min-h-7 w-full justify-start gap-2 px-2 font-mono text-xs aria-[current=true]:bg-primary-subtle aria-[current=true]:text-primary"
                            onClick={() => select(table)}
                          >
                            {table.type === "view" ? (
                              <Eye aria-hidden className="size-4 shrink-0" />
                            ) : (
                              <Table2 aria-hidden className="size-4 shrink-0" />
                            )}
                            <span className="min-w-0 flex-1 truncate text-left">
                              <Match name={table.name} term={term} />
                            </span>
                            {table.type === "view" && (
                              <span
                                aria-label={l("view")}
                                className="metadata rounded border px-1"
                              >
                                V
                              </span>
                            )}
                          </Button>
                          {selected?.id === table.id && !term && (
                            <ul className="my-1 ml-4 border-l pl-1.5">
                              {table.columns
                                .slice(
                                  0,
                                  allColumnsFor === table.id ? undefined : 5,
                                )
                                .map((column) => (
                                  <li key={column.id}>
                                    <Button
                                      variant="ghost"
                                      title={column.name}
                                      className="h-[22px] min-h-[22px] w-full justify-between gap-2 px-1.5 text-xs"
                                      onClick={() => openColumn(column.id)}
                                    >
                                      <span className="truncate font-mono text-muted-foreground">
                                        {column.name}
                                      </span>
                                      <span
                                        aria-hidden
                                        className="max-w-16 shrink-0 truncate font-mono text-[10px] text-muted-foreground"
                                      >
                                        {column.is_pk
                                          ? "PK"
                                          : column.fk_column_id
                                            ? "FK"
                                            : column.db_type}
                                      </span>
                                    </Button>
                                  </li>
                                ))}
                              {table.columns.length > 5 && (
                                <li>
                                  <Button
                                    size="sm"
                                    variant="link"
                                    className="h-6 min-h-6 px-1.5 text-xs"
                                    aria-expanded={allColumnsFor === table.id}
                                    onClick={() =>
                                      setAllColumnsFor((current) =>
                                        current === table.id
                                          ? undefined
                                          : table.id,
                                      )
                                    }
                                  >
                                    {allColumnsFor === table.id
                                      ? l("fewerColumns")
                                      : l("moreColumns", {
                                          count: table.columns.length - 5,
                                        })}
                                  </Button>
                                </li>
                              )}
                            </ul>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
