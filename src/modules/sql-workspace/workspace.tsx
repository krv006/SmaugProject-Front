import { usePanelRef } from "react-resizable-panels";
import { lazy, Suspense, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Clipboard,
  History as HistoryIcon,
  Maximize2,
  Minimize2,
  PanelLeft,
  Play,
  Save,
  Search,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import {
  DiscardDraft,
  Elapsed,
  Problem,
  Results,
  SaveQuestion,
  useDraftNavigation,
  useExecution,
  useSchema,
  type SqlQuery,
} from "@/core/query";
import { useQuestionVisualization, type VisualizationSlot } from "@/core/query";
import { QuestionToolbar } from "@/core/query/toolbar";
import {
  HttpError,
  type CollectionOut,
  type DataSourceOut,
  type QuestionOut,
  type SchemaOut,
  type UserOut,
} from "@/shared/api";
import { Button } from "@/shared/ui/button";
import { Alert } from "@/shared/ui/feedback";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/shared/ui/dialog";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/shared/ui/resizable";
import { SchemaBrowser, SourcePicker } from "./browser";
import type { EditorHandle } from "./editor";
import { History, historyKey } from "./history";
import { useLabels } from "./labels";
import {
  dialectNames,
  maxSqlLength,
  runnable,
  sqlErrorKind,
  sqlResultState,
} from "./model";

const Editor = lazy(() => import("./editor"));
const emptySchemas: SchemaOut[] = [];

type Props = {
  user: UserOut;
  sources: DataSourceOut[];
  collections: CollectionOut[];
  initialCollection?: string;
  initialSource?: string;
  initialSql?: string;
  savedQuestion?: QuestionOut;
  renderVisualization: VisualizationSlot;
  returnTo?: string;
};
const draftKey = (title: string, source: string | undefined, sql: string) =>
  JSON.stringify([title, source, sql]);

export function SqlWorkspace({
  user,
  sources,
  collections,
  initialCollection,
  initialSource,
  initialSql,
  savedQuestion,
  renderVisualization,
  returnTo,
}: Props) {
  const { l, t } = useLabels();
  const client = useQueryClient();
  const editor = useRef<EditorHandle>(null);
  const editorPanel = usePanelRef();
  const [sourceId, setSourceId] = useState(initialSource);
  const [sql, setSql] = useState(initialSql ?? "");
  const [title, setTitle] = useState(savedQuestion?.name ?? "");
  const [saved, setSaved] = useState(savedQuestion);
  const [selection, setSelection] = useState("");
  const [baseline, setBaseline] = useState(() =>
    draftKey(title, sourceId, sql),
  );
  const [schemaOpen, setSchemaOpen] = useState(true);
  const [focus, setFocus] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [visualize, setVisualize] = useState(false);
  const [sourceChanged, setSourceChanged] = useState(false);
  const [replacement, setReplacement] = useState<{
    source: string;
    sql: string;
  }>();
  const execution = useExecution<SqlQuery>();
  const source = sources.find((item) => item.id === sourceId);
  const schema = useSchema(source, user);
  const schemas = schema.isSuccess ? schema.data.schemas : emptySchemas;
  const query = source ? { data_source_id: source.id, sql } : undefined;
  const result =
    execution.result &&
    sources.some((item) => item.id === execution.result?.query.data_source_id)
      ? execution.result
      : undefined;
  const visualization = useQuestionVisualization(
    saved,
    result?.selection ? undefined : result,
  );
  const selectionViz = useQuestionVisualization(
    undefined,
    result?.selection ? result : undefined,
  );
  const dirty =
    draftKey(title, sourceId, sql) !== baseline || visualization.dirty;
  const { blocker } = useDraftNavigation(dirty, !!execution.running);
  const resultState = query ? sqlResultState(result, query) : "stale";
  const oversized = sql.length > maxSqlLength && [...sql].length > maxSqlLength;
  const enabled = !!query && !execution.running;
  const activeSelection = selection.trim() ? selection : undefined;
  const canRunFull = enabled && runnable(sql);
  const canSave =
    canRunFull &&
    resultState === "current" &&
    !result?.selection &&
    (!visualization.dirty || !!visualization.payload);
  const PanelDivider = (
    <ResizableHandle aria-label={l("resizeEditor")} withHandle />
  );

  async function run(selected?: string, editorText = sql) {
    if (!query || execution.running) return;
    const text = selected?.trim() ? selected : editorText;
    if (!runnable(text)) return;
    const isSelection = !!selected?.trim();
    await execution.run(
      { ...query, sql: text },
      isSelection ? { editorText } : undefined,
    );
    void client.invalidateQueries({ queryKey: historyKey(user.id) });
  }

  function changeSource(id: string) {
    if (!sources.some((item) => item.id === id) || id === sourceId) return;
    setSourceChanged(!!sql.trim() && !!sourceId);
    setSourceId(id);
  }
  function applyRestore(value: { source: string; sql: string }) {
    if (!sources.some((item) => item.id === value.source)) return;
    setSourceId(value.source);
    setSql(value.sql);
    setSelection("");
    setSourceChanged(false);
    setReplacement(undefined);
    setHistoryOpen(false);
  }
  function restore(id: string, text: string) {
    const value = { source: id, sql: text };
    if (
      sql.trim() &&
      (dirty || !saved) &&
      (value.sql !== sql || value.source !== sourceId)
    ) {
      setHistoryOpen(false);
      setReplacement(value);
    } else applyRestore(value);
  }

  const failure = execution.failure;
  const errorKind = sqlErrorKind(failure?.error);
  const retryFailure =
    failure &&
    enabled &&
    sourceId === failure.query.data_source_id &&
    (failure.selection?.editorText ?? failure.query.sql) === sql
      ? () => void run(failure.selection ? failure.query.sql : undefined)
      : undefined;
  const visibleEditor = (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-surface">
      <div className="flex shrink-0 flex-wrap items-center gap-1 border-b p-2">
        {(!schemaOpen || focus) && (
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label={l("openSchema")}
            onClick={() => {
              setSchemaOpen(true);
              setFocus(false);
            }}
          >
            <PanelLeft />
          </Button>
        )}
        <strong className="text-sm">{l("editor")}</strong>
        <span className="ml-auto" />
        <Button
          size="sm"
          variant="ghost"
          onClick={() =>
            void navigator.clipboard.writeText(sql).then(
              () => toast.success(l("copied")),
              () => toast.error(l("failed")),
            )
          }
          disabled={!sql}
        >
          <Clipboard />
          {l("copy")}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => editor.current?.find()}
        >
          <Search />
          {l("find")}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          aria-pressed={focus}
          onClick={() => {
            editorPanel.current?.resize(focus ? "53%" : "74%");
            setFocus(!focus);
          }}
        >
          {focus ? <Minimize2 /> : <Maximize2 />}
          {l(focus ? "unfocus" : "focus")}
        </Button>
      </div>
      <Suspense
        fallback={
          <p role="status" className="p-4">
            {l("loadEditor")}
          </p>
        }
      >
        <Editor
          ref={editor}
          value={sql}
          engine={source?.engine}
          schemas={schemas}
          onChange={setSql}
          onSelection={setSelection}
          onExecute={(text, fullText) => void run(text, fullText)}
        />
      </Suspense>
    </div>
  );

  return (
    <main className="flex h-[calc(100dvh-var(--header-height))] min-h-[550px] min-w-0 flex-col overflow-hidden">
      <QuestionToolbar
        title={title}
        onTitle={setTitle}
        label={l("newSql")}
        saved={!!saved && !dirty}
        meta={
          <>
            <SourcePicker
              source={source}
              sources={sources}
              choose={changeSource}
              disabled={!!execution.running}
            />
            {source && (
              <span className="max-w-full truncate text-xs text-muted-foreground">
                {dialectNames[source.engine]}
              </span>
            )}
          </>
        }
      >
        <Button variant="outline" onClick={() => setHistoryOpen(true)}>
          <HistoryIcon />
          {l("history")}
        </Button>
        <Button
          variant="outline"
          disabled={!canSave}
          onClick={() => setSaveOpen(true)}
        >
          <Save />
          {l("save")}
        </Button>
        {activeSelection && (
          <Button
            variant="outline"
            disabled={!canRunFull}
            onClick={() => void run()}
          >
            {l("runFull")}
          </Button>
        )}
        <Button
          disabled={!enabled || !runnable(activeSelection ?? sql)}
          onClick={() => void run(activeSelection)}
        >
          <Play />
          {l(activeSelection ? "runSelection" : "run")}
          <kbd className="hidden rounded bg-black/15 px-1.5 py-0.5 font-mono text-[11px] lg:inline">
            {navigator.platform.includes("Mac") ? "⌘" : "Ctrl"}+Enter
          </kbd>
        </Button>
      </QuestionToolbar>
      {visualize &&
        renderVisualization({
          ...(result?.selection ? selectionViz : visualization),
          title,
          result,
          stale: resultState === "stale",
          failure: execution.failure?.error,
          running: !!execution.running,
          cancel:
            execution.running && !execution.cancel
              ? () => void execution.stop()
              : undefined,
          canRun: canRunFull,
          run: () => void run(),
          close: () => setVisualize(false),
        })}
      <div
        className={
          visualize
            ? "hidden"
            : "flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-b bg-surface px-4 py-2 text-xs text-muted-foreground"
        }
      >
        <span>{l("readOnly")}</span>
        {!result && source && (
          <Button size="sm" variant="ghost" onClick={() => setVisualize(true)}>
            {l("visualize")}
          </Button>
        )}
        {!sources.length && <span role="status">{l("noSource")}</span>}
        {returnTo && (
          <span>
            {l("transition")}. {l("oneWay")}{" "}
            <Link to={returnTo} className="font-medium text-primary underline">
              {l("back")}
            </Link>
          </span>
        )}
        {sourceChanged && <span role="status">{l("sourceChanged")}</span>}
        {oversized && (
          <span role="alert" className="text-destructive">
            {l("maxSql")}
          </span>
        )}
        {result?.selection && (
          <span role="status" className="font-medium text-warning">
            {l("selectionSave")}
          </span>
        )}
      </div>
      <div className={visualize ? "hidden" : "min-h-0 min-w-0 flex-1"}>
        <ResizablePanelGroup>
          {schemaOpen && !focus && (
            <>
              <ResizablePanel
                id="sql-schema"
                defaultSize="256px"
                minSize="185px"
                maxSize="440px"
                groupResizeBehavior="preserve-pixel-size"
              >
                <SchemaBrowser
                  key={sourceId}
                  source={source}
                  schemas={schemas}
                  pending={schema.isPending}
                  error={schema.error}
                  retry={() => void schema.refetch()}
                  insert={(value) => editor.current?.insert(value)}
                  collapse={() => setSchemaOpen(false)}
                />
              </ResizablePanel>
              <ResizableHandle aria-label={l("resizeSchema")} withHandle />
            </>
          )}
          <ResizablePanel id="sql-main" minSize="40%">
            <ResizablePanelGroup orientation="vertical">
              <ResizablePanel
                id="sql-editor"
                panelRef={editorPanel}
                defaultSize={focus ? "75%" : "53%"}
                minSize="145px"
              >
                {visibleEditor}
              </ResizablePanel>
              {PanelDivider}
              <ResizablePanel id="sql-results" minSize="120px">
                <div
                  className="h-full min-w-0 space-y-3 overflow-auto bg-background p-3"
                  aria-label={l("results")}
                >
                  {execution.running && (
                    <div className="space-y-2 rounded-md border bg-surface p-4">
                      <div
                        className="flex items-center justify-between gap-2"
                        role="status"
                      >
                        <b>{l("running")}</b>
                        <Elapsed
                          key={execution.running.id}
                          started={execution.running.started}
                        />
                      </div>
                      {execution.cancel ? (
                        <div className="space-y-2">
                          <p role="status">{l(execution.cancel)}</p>
                          {(execution.cancel === "cancelFailed" ||
                            execution.cancel === "terminal") && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setHistoryOpen(true)}
                            >
                              {l("history")}
                            </Button>
                          )}
                        </div>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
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
                        showCode
                        message={errorKind ? l(errorKind) : undefined}
                        retry={retryFailure}
                      />
                      {failure.error instanceof HttpError &&
                        !failure.error.status && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setHistoryOpen(true)}
                          >
                            {l("history")}
                          </Button>
                        )}
                      <p className="wrap-anywhere px-1 font-mono text-xs text-muted-foreground">
                        {l("execution")} {failure.id}
                      </p>
                    </div>
                  )}
                  <Results
                    result={result}
                    stale={resultState === "stale"}
                    run={() => void run()}
                    busy={!!execution.running}
                    canRun={canRunFull}
                    context={
                      result
                        ? l(result.selection ? "selectionOutput" : "whole")
                        : undefined
                    }
                    visualize={() => setVisualize(true)}
                  />
                </div>
              </ResizablePanel>
            </ResizablePanelGroup>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
      {historyOpen && (
        <History
          userId={user.id}
          sources={sources}
          close={() => setHistoryOpen(false)}
          restore={restore}
          disabled={!!execution.running}
        />
      )}
      {saveOpen && canSave && query && (
        <SaveQuestion
          title={title}
          saved={saved}
          query={query}
          visualization={visualization.payload}
          user={user}
          collections={collections}
          initialCollection={initialCollection}
          close={() => setSaveOpen(false)}
          success={(item) => {
            setSaved(item);
            visualization.accept();
            setTitle(item.name);
            setBaseline(draftKey(item.name, sourceId, sql));
            setSaveOpen(false);
            toast.success(l("saved"));
          }}
        />
      )}
      <Dialog
        open={!!replacement}
        onOpenChange={(open) => {
          if (!open) setReplacement(undefined);
        }}
      >
        <DialogContent>
          <DialogTitle>{l("restore")}</DialogTitle>
          <DialogDescription>{l("restoreHint")}</DialogDescription>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setReplacement(undefined)}>
              {t("cancel")}
            </Button>
            <Button
              onClick={() => {
                if (replacement) applyRestore(replacement);
              }}
            >
              {l("restore")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <DiscardDraft blocker={blocker} />
    </main>
  );
}
