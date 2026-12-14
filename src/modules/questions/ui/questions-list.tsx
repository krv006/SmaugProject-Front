import { collectionPath, hierarchy } from "@/core/collection";
import { useEffect, useMemo, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import {
  ChartNoAxesColumn,
  ChartPie,
  ChartLine,
  Hash,
  Table2,
  Plus,
} from "lucide-react";
import { Problem } from "@/core/query";
import { variants } from "@/core/visualization";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/shared/ui/table";
import { questionListOptions } from "../api/queries";
import { filterQuestions, questionAccess, variantOf } from "../lib/questions";
import { useQuestionLabels } from "../model/labels";
import { QuestionActions, type QuestionContext } from "./question-actions";

type Creation = {
  visual?: string;
  sql?: string;
  connect?: string;
  upload?: string;
  unavailable: boolean;
  error?: Error;
  retry: () => void;
};
const icons = {
  table: Table2,
  pivot: Table2,
  kpi: Hash,
  line: ChartLine,
  area: ChartLine,
  pie: ChartPie,
  donut: ChartPie,
};

export function QuestionsList({
  context,
  creation,
}: {
  context: QuestionContext;
  creation: Creation;
}) {
  const { l, t, locale, variantLabel } = useQuestionLabels();
  const [params, setParams] = useSearchParams();
  const latest = useRef(params);
  useEffect(() => {
    latest.current = params;
  }, [params]);
  const collectionTree = useMemo(
    () => hierarchy(context.collections),
    [context.collections],
  );
  const query = useQuery(questionListOptions(context.user.id));
  const filtered = filterQuestions(
    query.isSuccess ? query.data : [],
    params,
    locale,
  );
  const active = ["q", "mode", "collection", "viz"].some((key) =>
    params.get(key),
  );
  const canCreate = creation.visual || creation.sql;
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "short",
    timeZone: "Asia/Tashkent",
  });

  function update(next: URLSearchParams) {
    latest.current = next;
    setParams(next, { replace: true });
  }
  function set(key: string, value: string) {
    const next = new URLSearchParams(latest.current);
    if (value) next.set(key, value);
    else next.delete(key);
    update(next);
  }
  function clear() {
    const next = new URLSearchParams(latest.current);
    for (const key of ["q", "mode", "collection", "viz"]) next.delete(key);
    update(next);
  }

  const filters = [
    {
      key: "mode",
      label: l("type"),
      options: [
        ["builder", t("visual")],
        ["sql", "SQL"],
      ],
    },
    {
      key: "collection",
      label: t("collection"),
      options: [
        ["-", l("uncategorized")],
        ...context.collections.map((item) => [
          item.id,
          collectionPath(collectionTree, item.id, t("personal")),
        ]),
      ],
    },
    {
      key: "viz",
      label: l("view"),
      options: variants.map((variant) => [variant, variantLabel(variant)]),
    },
    {
      key: "sort",
      label: l("sort"),
      options: [
        ["updated", l("updated")],
        ["name", l("name")],
      ],
    },
  ];

  return (
    <main className="mx-auto max-w-[1500px] min-w-0 space-y-5 p-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{t("questions")}</h1>
          <p className="mt-1 text-muted-foreground">{l("intro")}</p>
        </div>
        {canCreate && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button>
                <Plus />
                {t("create") + " " + t("question").toLocaleLowerCase(locale)}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {creation.visual && (
                <DropdownMenuItem asChild>
                  <Link to={creation.visual}>{t("visual")}</Link>
                </DropdownMenuItem>
              )}
              {creation.sql && (
                <DropdownMenuItem asChild>
                  <Link to={creation.sql}>{t("sql")}</Link>
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </header>
      {creation.error && (
        <Problem error={creation.error} retry={creation.retry} />
      )}
      {creation.unavailable && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border p-3">
          <span>{l("noSource")}</span>
          {creation.connect && (
            <Button variant="outline" asChild>
              <Link to={creation.connect}>{t("connect")}</Link>
            </Button>
          )}
          {creation.upload && (
            <Button variant="outline" asChild>
              <Link to={creation.upload}>{t("upload")}</Link>
            </Button>
          )}
        </div>
      )}
      <div className="flex flex-wrap items-end gap-3">
        <label className="grid min-w-52 flex-1 gap-1 text-sm">
          {l("search")}
          <Input
            maxLength={200}
            type="search"
            value={params.get("q") ?? ""}
            onChange={(event) => set("q", event.target.value)}
          />
        </label>
        {filters.map((filter) => (
          <label
            className="grid w-36 min-w-0 max-w-full gap-1 text-sm"
            key={filter.key}
          >
            {filter.label}
            <select
              aria-label={filter.label}
              className="h-9 w-full min-w-0 rounded-md border bg-surface px-2"
              value={
                params.get(filter.key) ?? (filter.key === "sort" ? "name" : "")
              }
              onChange={(event) => set(filter.key, event.target.value)}
            >
              {filter.key !== "sort" && <option value="">{l("all")}</option>}
              {filter.options.map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        ))}
        {active && (
          <Button variant="outline" onClick={clear}>
            {l("clear")}
          </Button>
        )}
      </div>
      {query.isPending ? (
        <p role="status">{t("loading")}</p>
      ) : query.isError ? (
        <Problem error={query.error} retry={() => void query.refetch()} />
      ) : (
        <div className="rounded-lg border bg-surface">
          <div
            className="border-b px-4 py-3 text-sm text-muted-foreground"
            role="status"
          >
            {l("count")}: {filtered.length.toLocaleString(locale)}
            {query.isFetching && " · " + t("loading")}
          </div>
          {!filtered.length ? (
            <p className="my-16 text-center">
              {!active
                ? l("none")
                : params.get("q")
                  ? l("noSearch")
                  : l("noMatch")}
            </p>
          ) : (
            <Table className="table-fixed">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[29%]">{l("name")}</TableHead>
                  <TableHead className="w-[11%]">{l("type")}</TableHead>
                  <TableHead className="w-[13%]">{l("view")}</TableHead>
                  <TableHead className="w-[19%]">{t("collection")}</TableHead>
                  <TableHead>{l("source")}</TableHead>
                  <TableHead>{l("updated")}</TableHead>
                  <TableHead className="w-12">
                    <span className="sr-only">{l("actions")}</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((item) => {
                  const variant = variantOf(item);
                  const Icon =
                    icons[variant as keyof typeof icons] ?? ChartNoAxesColumn;
                  return (
                    <TableRow key={item.id}>
                      <TableCell>
                        <Link
                          className="flex items-center gap-2 font-medium hover:underline"
                          to={context.href(item.id)}
                        >
                          <Icon className="size-4 shrink-0 text-primary" />
                          <span className="whitespace-normal break-words min-w-0">
                            {item.name}
                          </span>
                        </Link>
                      </TableCell>
                      <TableCell>
                        {item.mode === "sql" ? "SQL" : t("visual")}
                      </TableCell>
                      <TableCell className="whitespace-normal">
                        {variantLabel(variant)}
                      </TableCell>
                      <TableCell className="whitespace-normal break-words">
                        {collectionPath(
                          collectionTree,
                          item.collection_id,
                          t("personal"),
                        ) || (item.collection_id ? "—" : l("uncategorized"))}
                      </TableCell>
                      <TableCell className="whitespace-normal break-words">
                        {questionAccess(context.user, item, context.sources)
                          .source?.name ?? "—"}
                      </TableCell>
                      <TableCell className="whitespace-normal">
                        {Number.isFinite(Date.parse(item.updated_at))
                          ? date.format(new Date(item.updated_at))
                          : "—"}
                      </TableCell>
                      <TableCell>
                        <QuestionActions item={item} context={context} open />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </div>
      )}
    </main>
  );
}
