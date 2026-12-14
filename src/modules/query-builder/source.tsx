import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Database, FileSpreadsheet, Table2 } from "lucide-react";
import {
  listQuestions,
  type DataSourceOut,
  type QuestionOut,
  type ResultColumn,
  type SpecSource,
  type TableOut,
  type UserOut,
} from "@/shared/api";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { useLabels } from "./labels";
import { Problem, useSchema } from "@/core/query";

export type StartingData = {
  source: DataSourceOut;
  spec: SpecSource;
  label: string;
  fields: ResultColumn[];
  table?: TableOut;
};

export function questionList(user: UserOut, enabled: boolean) {
  return {
    queryKey: ["questions", user.id],
    enabled,
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      listQuestions(undefined, { signal }),
  };
}
export function allowedQuestion(q: QuestionOut, source: DataSourceOut) {
  return q.data_source_id === source.id && q.result_columns.length > 0;
}
export function tableData(
  source: DataSourceOut,
  table: TableOut,
  schema: string,
): StartingData {
  return {
    source,
    spec: { table_id: table.id },
    label: [schema, table.name].filter(Boolean).join("."),
    table,
    fields: table.columns.map((c) => ({ name: c.name, type: c.semantic_type })),
  };
}
export function questionData(
  source: DataSourceOut,
  q: QuestionOut,
): StartingData {
  return {
    source,
    spec: { question_id: q.id },
    label: q.name,
    fields: q.result_columns,
  };
}

export function SourcePicker({
  sources,
  user,
  initial,
  exclude,
  select,
}: {
  sources: DataSourceOut[];
  user: UserOut;
  initial?: string;
  exclude?: string;
  select: (data: StartingData) => void;
}) {
  const { l, t } = useLabels();
  const [sourceId, setSourceId] = useState(initial ?? sources[0]?.id);
  const [saved, setSaved] = useState(false);
  const [selectedSchema, setSelectedSchema] = useState("");
  const [term, setTerm] = useState("");
  const source = sources.find((s) => s.id === sourceId);
  const schema = useSchema(source, user, !saved);
  const questions = useQuery(questionList(user, saved && !!source));
  const needle = term.trim().toLowerCase();
  const tables = schema.isSuccess
    ? schema.data.schemas
        .filter((group) => !selectedSchema || group.name === selectedSchema)
        .flatMap((group) =>
          group.tables
            .filter((table) =>
              (group.name + "." + table.name).toLowerCase().includes(needle),
            )
            .map((table) => tableData(source!, table, group.name)),
        )
    : [];
  const items =
    questions.isSuccess && source
      ? questions.data
          .filter(
            (q) =>
              q.id !== exclude &&
              allowedQuestion(q, source) &&
              q.name.toLowerCase().includes(needle),
          )
          .map((q) => questionData(source, q))
      : [];
  const query = saved ? questions : schema;
  const rows = saved ? items : tables;

  if (!sources.length)
    return (
      <p className="rounded-lg border bg-surface p-5 text-muted-foreground">
        {l("noSources")}
      </p>
    );
  return (
    <div className="grid min-w-0 gap-3 sm:grid-cols-[minmax(135px,180px)_minmax(0,1fr)]">
      <div
        className="max-h-72 space-y-1 overflow-auto"
        aria-label={l("source")}
      >
        {sources.map((s) => (
          <Button
            key={s.id}
            size="sm"
            variant={s.id === sourceId ? "secondary" : "ghost"}
            className="w-full justify-start"
            aria-pressed={s.id === sourceId}
            title={s.name}
            onClick={() => {
              setSourceId(s.id);
              setSelectedSchema("");
            }}
          >
            {s.engine === "files" ? <FileSpreadsheet /> : <Database />}
            <span className="truncate">{s.name}</span>
          </Button>
        ))}
      </div>
      <div className="min-w-0 space-y-3">
        <div className="flex flex-wrap gap-1">
          <Button
            variant={!saved ? "secondary" : "ghost"}
            size="sm"
            aria-pressed={!saved}
            onClick={() => setSaved(false)}
          >
            {l("tables")}
          </Button>
          <Button
            variant={saved ? "secondary" : "ghost"}
            size="sm"
            aria-pressed={saved}
            onClick={() => setSaved(true)}
          >
            {l("questions")}
          </Button>
        </div>
        <Input
          aria-label={l("search")}
          placeholder={l("search")}
          value={term}
          onChange={(event) => setTerm(event.target.value)}
        />
        <div
          className={
            saved
              ? "min-w-0"
              : "grid min-w-0 gap-2 sm:grid-cols-[minmax(105px,145px)_minmax(0,1fr)]"
          }
        >
          {!saved && (
            <div
              role="group"
              aria-label={l("schemas")}
              className="max-h-72 space-y-1 overflow-auto rounded-md border p-1"
            >
              <Button
                size="sm"
                variant={selectedSchema ? "ghost" : "secondary"}
                aria-pressed={!selectedSchema}
                className="w-full justify-start"
                onClick={() => setSelectedSchema("")}
              >
                {l("allSchemas")}
              </Button>
              {schema.isSuccess &&
                schema.data.schemas.map((group) => (
                  <Button
                    key={group.name}
                    size="sm"
                    variant={
                      selectedSchema === group.name ? "secondary" : "ghost"
                    }
                    aria-pressed={selectedSchema === group.name}
                    className="w-full justify-start"
                    title={group.name}
                    onClick={() => setSelectedSchema(group.name)}
                  >
                    <span className="truncate font-mono">{group.name}</span>
                  </Button>
                ))}
            </div>
          )}
          <div className="min-w-0">
            {source &&
              (query.isPending ? (
                <p role="status">{t("loading")}</p>
              ) : query.isError ? (
                <Problem
                  error={query.error}
                  retry={() => void query.refetch()}
                />
              ) : rows.length === 0 ? (
                <p className="p-3 text-muted-foreground">
                  {!saved && !needle ? l("emptySchema") : l("nothing")}
                </p>
              ) : (
                <div className="max-h-72 overflow-auto rounded-md border">
                  {rows.map((item) => (
                    <Button
                      variant="ghost"
                      className="w-full justify-start rounded-none"
                      title={item.label}
                      key={item.spec.table_id ?? item.spec.question_id}
                      onClick={() => select(item)}
                    >
                      <Table2 />
                      <span className="truncate">{item.label}</span>
                      {item.table && (
                        <span className="ml-auto text-xs text-muted-foreground">
                          {item.table.type}
                        </span>
                      )}
                    </Button>
                  ))}
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}
