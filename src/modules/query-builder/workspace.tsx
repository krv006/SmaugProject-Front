import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Code2, Database, Play, Save } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { canQuery } from "@/core/auth";
import {
  HttpError,
  type CompileRequest,
  type DataSourceOut,
  type QuestionOut,
  type CollectionOut,
  type UserOut,
} from "@/shared/api";
import { Button } from "@/shared/ui/button";
import type { Settings } from "@/core/visualization";
import { useQuestionVisualization, type VisualizationSlot } from "@/core/query";
import { QuestionToolbar } from "@/core/query/toolbar";
import { Alert } from "@/shared/ui/feedback";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Configuration } from "./configuration";
import { SqlPreview, type SqlHandoff } from "./dialogs";
import {
  useExecution,
  SaveQuestion,
  useDraftNavigation,
  DiscardDraft,
} from "@/core/query";
import { useLabels } from "./labels";
import {
  initialDraft,
  isSection,
  serialize,
  type Draft,
  type Section,
} from "./model";
import { Elapsed, Problem, Results, type ExecutionResult } from "@/core/query";
import { SourcePicker, type StartingData } from "./source";

export type WorkspaceSnapshot = {
  data: StartingData;
  draft: Draft;
  title: string;
  saved?: QuestionOut;
  result?: ExecutionResult;
  baseline: string;
  visualization?: Settings;
};
export type Transfer = {
  returnTo: string;
  value: SqlHandoff;
  snapshot: WorkspaceSnapshot;
};
export const transferKey = (user: string, key: string | null) => [
  "question-transfer",
  user,
  key,
];

function draftKey(title: string, data?: StartingData, draft?: Draft) {
  return JSON.stringify([title, data?.source.id, draft]);
}

export function QueryWorkspace({
  user,
  sources,
  collections,
  initialCollection,
  initial,
  initialSource,
  savedQuestion,
  renderVisualization,
  resume,
  sqlPath,
}: {
  user: UserOut;
  sources: DataSourceOut[];
  collections: CollectionOut[];
  initialCollection?: string;
  initial?: StartingData;
  initialSource?: string;
  savedQuestion?: QuestionOut;
  renderVisualization: VisualizationSlot;
  resume?: WorkspaceSnapshot;
  sqlPath: string;
}) {
  const { l, t } = useLabels();
  const navigate = useNavigate();
  const location = useLocation();
  const client = useQueryClient();
  const [data, setData] = useState(resume?.data ?? initial);
  const [draft, setDraft] = useState(
    resume?.draft ??
      (initial
        ? initialDraft(initial.spec, savedQuestion?.query_spec)
        : undefined),
  );
  const [title, setTitle] = useState(
    resume?.title ?? savedQuestion?.name ?? "",
  );
  const [saved, setSaved] = useState(resume?.saved ?? savedQuestion);
  const [baseline, setBaseline] = useState(
    () => resume?.baseline ?? draftKey(title, data, draft),
  );
  const workspaceTop = useRef<HTMLElement>(null);
  const [picker, showPicker] = useState(false);
  const [switchTo, setSwitchTo] = useState<StartingData>();
  const [showErrors, setShowErrors] = useState(false);
  const [collapsed, collapse] = useState(false);
  const [sql, setSql] = useState<CompileRequest>();
  const [save, showSave] = useState(false);
  const [viz, setViz] = useState(false);
  const execution = useExecution();

  const lastResult = execution.result ?? resume?.result;
  const result =
    lastResult && sources.some((s) => s.id === lastResult.query.data_source_id)
      ? lastResult
      : undefined;
  const visualization = useQuestionVisualization(
    saved,
    result,
    resume?.visualization,
  );
  const dirty =
    draftKey(title, data, draft) !== baseline || visualization.dirty;
  const { leaving, blocker } = useDraftNavigation(dirty, !!execution.running);
  const allowed = data && sources.some((s) => s.id === data.source.id);
  const sqlGrant =
    data &&
    sources.some((s) => s.id === data.source.id && canQuery(user, s, "sql"));
  const validation =
    draft && data ? serialize(draft, data.fields, data.source.engine) : null;
  const query =
    allowed && data && validation?.spec
      ? { data_source_id: data.source.id, query_spec: validation.spec }
      : null;
  const sameQuery = (other?: CompileRequest) =>
    !!query && !!other && JSON.stringify(query) === JSON.stringify(other);
  const stale = !!result && !sameQuery(result.query);
  const errors: Section[] = showErrors ? [...(validation?.errors ?? [])] : [];
  const failure = execution.failure;
  if (
    failure &&
    sameQuery(failure.query) &&
    failure.error instanceof HttpError &&
    failure.error.status === 422
  ) {
    for (const issue of failure.error.validationErrors) {
      const section = issue.loc.find(isSection);
      if (section && !errors.includes(section)) errors.push(section);
    }
    const field = failure.error.details?.column;
    if (typeof field === "string" && draft) {
      if (
        draft.filters.some((f) =>
          ("any_of" in f ? f.any_of : [f]).some((c) => c.column === field),
        )
      )
        errors.push("filters");
      if (draft.columns?.includes(field)) errors.push("columns");
      if (draft.aggregations.some((a) => a.column === field))
        errors.push("aggregations");
      if (draft.group_by.some((g) => g.column === field))
        errors.push("group_by");
      if (draft.order_by.some((o) => o.by === field)) errors.push("order_by");
    }
  }

  function choose(next: StartingData) {
    const same =
      next.source.id === data?.source.id &&
      next.spec.table_id === data.spec.table_id &&
      next.spec.question_id === data.spec.question_id;
    if (same) {
      showPicker(false);
      return;
    }
    const configured =
      draft &&
      (draft.columns ||
        draft.filters.length ||
        draft.aggregations.length ||
        draft.group_by.length ||
        draft.order_by.length ||
        draft.limit !== 1000);
    if (configured) {
      showPicker(false);
      setSwitchTo(next);
      return;
    }
    applySource(next);
  }
  function applySource(next: StartingData) {
    setData(next);
    setDraft(initialDraft(next.spec));
    setShowErrors(false);
    collapse(false);
    showPicker(false);
    setSwitchTo(undefined);
  }
  async function run() {
    setShowErrors(true);
    if (!query) {
      collapse(false);
      return;
    }
    collapse(true);
    workspaceTop.current?.scrollIntoView({ block: "start" });
    const failure = await execution.run(query);
    if (failure instanceof HttpError && failure.status === 422) collapse(false);
  }
  function handoff(value: SqlHandoff) {
    if (!data || !draft || !sqlGrant) return;
    const token = crypto.randomUUID();
    const params = new URLSearchParams(location.search);
    params.set("resume", token);
    const returnTo = location.pathname + "?" + params.toString();
    const snapshot: WorkspaceSnapshot = {
      data,
      draft,
      title,
      saved,
      result,
      baseline,
      visualization: visualization.draft,
    };
    client.setQueryDefaults(["question-transfer"], { gcTime: 30 * 60_000 });
    const transfer: Transfer = {
      returnTo,
      value,
      snapshot,
    };
    client.setQueryData(transferKey(user.id, token), transfer);
    client.setQueryData(transferKey(user.id, location.key), transfer);
    leaving.current = true;
    void navigate(sqlPath + "?" + new URLSearchParams({ transfer: token }));
  }

  if (data && !allowed)
    return (
      <p role="alert" className="p-6">
        {t("forbidden")}
      </p>
    );
  return (
    <main
      ref={workspaceTop}
      className={
        viz
          ? "flex min-h-[calc(100dvh-var(--header-height))] min-w-0 flex-col"
          : "mx-auto min-w-0 max-w-[1120px] space-y-4 p-5 md:p-6"
      }
    >
      <QuestionToolbar
        title={title}
        onTitle={setTitle}
        label={l("new")}
        saved={!!saved && !dirty}
        sticky
        meta={
          data && (
            <span
              className="max-w-full truncate rounded border bg-surface px-2 py-0.5"
              title={data.source.name}
            >
              {data.source.name}
            </span>
          )
        }
      >
        {data && (
          <Button
            variant="outline"
            disabled={!query || !!execution.running}
            onClick={() => query && setSql(query)}
          >
            <Code2 />
            {l("viewSql")}
          </Button>
        )}
        <Button
          variant="outline"
          disabled={
            !query ||
            stale ||
            !!execution.running ||
            (visualization.dirty && !visualization.payload)
          }
          onClick={() => showSave(true)}
        >
          <Save />
          {l("save")}
        </Button>
        <Button
          disabled={!data || !!execution.running}
          onClick={() => void run()}
        >
          <Play />
          {l(execution.running ? "running" : "run")}
        </Button>
      </QuestionToolbar>

      {viz &&
        renderVisualization({
          ...visualization,
          title,
          result,
          stale,
          failure: failure?.error,
          running: !!execution.running,
          cancel:
            execution.running && !execution.cancel
              ? () => void execution.stop()
              : undefined,
          canRun: !!data && !execution.running,
          run: () => void run(),
          close: () => setViz(false),
        })}
      {!viz && !result && data && (
        <Button variant="outline" onClick={() => setViz(true)}>
          {l("visualize")}
        </Button>
      )}
      <div hidden={viz} className="space-y-4">
        {[...new Set(errors)].length > 0 && (
          <Alert tone="danger">
            <div className="flex flex-wrap gap-2">
              <strong>{l("invalid")}</strong>
              {[...new Set(errors)].map((section) => (
                <button
                  key={section}
                  type="button"
                  className="underline"
                  onClick={() => {
                    const step = document.getElementById("qb-" + section);
                    step?.scrollIntoView({ block: "center" });
                    step
                      ?.querySelector<HTMLElement>("input, select, button")
                      ?.focus({ preventScroll: true });
                  }}
                >
                  {l(section)}
                </button>
              ))}
            </div>
          </Alert>
        )}
        {!data && (
          <section className="max-w-4xl space-y-4 rounded-lg border bg-surface p-5">
            <h2 className="text-lg font-semibold">{l("starting")}</h2>
            <SourcePicker
              sources={sources}
              user={user}
              initial={initialSource}
              exclude={saved?.id}
              select={choose}
            />
          </section>
        )}
        {data && draft && (
          <div className="grid min-w-0 items-start gap-4">
            <div className="min-w-0 space-y-3">
              <section
                id="qb-source"
                className="flex min-w-0 flex-wrap items-center gap-3 rounded-lg border bg-surface p-4"
              >
                <Database className="size-4 shrink-0 text-primary" />
                <h2 className="font-semibold">{l("source")}</h2>
                <span
                  title={data.label}
                  className="min-w-0 flex-1 truncate font-mono"
                >
                  {data.label}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => showPicker(true)}
                >
                  {l("change")}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => collapse(!collapsed)}
                >
                  {l(collapsed ? "configure" : "hide")}
                </Button>
                {errors.includes("source") && (
                  <p className="w-full text-destructive">{l("invalidStep")}</p>
                )}
              </section>
              {!collapsed && (
                <Configuration
                  key={data.spec.table_id ?? data.spec.question_id}
                  data={data}
                  draft={draft}
                  change={setDraft}
                  errors={errors}
                  user={user.id}
                />
              )}
            </div>
            <div className="min-w-0 space-y-3">
              {execution.running && (
                <div className="space-y-3 rounded-lg border bg-surface p-5">
                  <div
                    className="flex flex-wrap items-center justify-between gap-2"
                    role="status"
                  >
                    <b>{l("running")}</b>
                    <Elapsed
                      key={execution.running.id}
                      started={execution.running.started}
                    />
                  </div>
                  {execution.cancel ? (
                    <p role="status">{l(execution.cancel)}</p>
                  ) : (
                    <Button
                      variant="outline"
                      onClick={() => void execution.stop()}
                    >
                      {l("cancelRequest")}
                    </Button>
                  )}
                </div>
              )}
              {execution.completed && (
                <Alert tone="info">{l("completed")}</Alert>
              )}
              {failure && (
                <div className="space-y-1">
                  <Problem
                    error={failure.error}
                    retry={query ? () => void run() : undefined}
                  />
                  <p className="wrap-anywhere px-1 font-mono text-xs text-muted-foreground">
                    {l("execution")} {failure.id}
                  </p>
                </div>
              )}
              <Results
                result={result}
                stale={stale}
                run={() => void run()}
                busy={!!execution.running}
                visualize={() => setViz(true)}
              />
            </div>
          </div>
        )}
      </div>
      <Dialog open={picker} onOpenChange={showPicker}>
        <DialogContent className="sm:max-w-3xl">
          <DialogTitle>{l("starting")}</DialogTitle>
          <DialogDescription>{l("source")}</DialogDescription>
          {picker && (
            <SourcePicker
              sources={sources}
              user={user}
              initial={data?.source.id}
              exclude={saved?.id}
              select={choose}
            />
          )}
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!switchTo}
        onOpenChange={(open) => {
          if (!open) setSwitchTo(undefined);
        }}
      >
        <DialogContent>
          <DialogTitle>{l("change")}</DialogTitle>
          <DialogDescription>{l("clear")}</DialogDescription>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setSwitchTo(undefined)}>
              {t("cancel")}
            </Button>
            <Button
              onClick={() => {
                if (switchTo) applySource(switchTo);
              }}
            >
              {l("change")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      {sql && data && (
        <SqlPreview
          query={sql}
          permitted={!!allowed}
          canTransfer={!!sqlGrant}
          sourceName={data.source.name}
          onClose={() => setSql(undefined)}
          handoff={handoff}
        />
      )}
      {save && query && (
        <SaveQuestion
          title={title}
          saved={saved}
          query={query}
          visualization={visualization.payload}
          user={user}
          collections={collections}
          initialCollection={initialCollection}
          close={() => showSave(false)}
          success={(item) => {
            setSaved(item);
            visualization.accept();
            setTitle(item.name);
            setBaseline(draftKey(item.name, data, draft));
            showSave(false);
            toast.success(l("saved"));
          }}
        />
      )}
      <DiscardDraft blocker={blocker} />
    </main>
  );
}
