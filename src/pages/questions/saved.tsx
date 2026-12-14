import { lazy, Suspense, useRef, useState, useEffect } from "react";
import {
  generatePath,
  Link,
  useNavigate,
  useOutletContext,
  useParams,
} from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { paths, type Navigation } from "@/modules/navigation";
import {
  accessLost,
  questionAccess,
  QuestionActions,
  QuestionsList,
  useQuestionLabels,
  type QuestionContext,
} from "@/modules/questions";
import { defaults, restore } from "@/core/visualization";
import {
  Problem,
  ResultMetadata,
  requestQueryCancellation,
} from "@/core/query";
import {
  exportQuestion,
  HttpError,
  questionResults,
  readQuestion,
  type QuestionOut,
} from "@/shared/api";
import { useTheme } from "@/shared/theme";
import { Button } from "@/shared/ui/button";
import { Alert } from "@/shared/ui/feedback";

const Renderer = lazy(async () => ({
  default: (await import("@/modules/visualization")).VisualizationRenderer,
}));
const href = (id: string) => generatePath(paths.question, { id });
const editHref = (id: string) => generatePath(paths.questionEdit, { id });

export default function SavedQuestionsPage() {
  const nav = useOutletContext<Navigation>();
  const navigate = useNavigate();
  const { id } = useParams();
  const context: QuestionContext = {
    user: nav.user,
    collections: nav.items,
    sources: nav.sources.isSuccess ? nav.sources.data : [],
    href,
    editHref,
    onDuplicate: (id) => void navigate(href(id)),
    onDelete: (deleted) => {
      if (deleted === id) void navigate(paths.questions, { replace: true });
    },
  };
  if (nav.route === "question")
    return (
      <QuestionDetail
        key={nav.user.id + ":" + id}
        id={id ?? ""}
        context={context}
      />
    );
  return (
    <QuestionsList
      context={context}
      creation={{
        visual: nav.allowed.visual ? paths.visual : undefined,
        sql: nav.allowed.sql ? paths.sql : undefined,
        connect: nav.allowed.connect ? paths.connect : undefined,
        upload: nav.user.role === "admin" ? paths.upload : undefined,
        unavailable:
          nav.sources.isSuccess && !nav.allowed.visual && !nav.allowed.sql,
        error: nav.sources.isError ? nav.sources.error : undefined,
        retry: () => void nav.sources.refetch(),
      }}
    />
  );
}

function QuestionDetail({
  id,
  context,
}: {
  id: string;
  context: QuestionContext;
}) {
  const { l, t } = useQuestionLabels();
  const valid = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id);
  const query = useQuery({
    queryKey: ["question-editor", context.user.id, id],
    queryFn: ({ signal }) => readQuestion(id, { signal }),
    enabled: valid,
  });
  if (
    !valid ||
    (query.error instanceof HttpError && query.error.status === 404)
  ) {
    return (
      <main className="space-y-4 p-6">
        <h1 className="text-xl font-semibold">{l("notFound")}</h1>
        <Button asChild variant="outline">
          <Link to={paths.questions}>{t("questions")}</Link>
        </Button>
      </main>
    );
  }
  if (query.isError)
    return (
      <main className="p-6">
        <Problem error={query.error} retry={() => void query.refetch()} />
      </main>
    );
  if (!query.data)
    return (
      <p className="p-6" role="status">
        {t("loading")}
      </p>
    );
  return <QuestionResult item={query.data} context={context} />;
}

function QuestionResult({
  item,
  context,
}: {
  item: QuestionOut;
  context: QuestionContext;
}) {
  const { l, t, locale, variantLabel } = useQuestionLabels();
  const { resolved: theme } = useTheme();
  const client = useQueryClient();
  const [table, setTable] = useState(false);
  const bypass = useRef(false);
  const active = useRef<string>();
  const cancelling = useRef(false);
  const [cancelStatus, setCancelStatus] = useState<
    "pending" | "accepted" | "cancelFailed" | "terminal"
  >();
  const key = ["question-results", context.user.id, item.id];
  const result = useQuery({
    queryKey: key,
    queryFn: async ({ signal }) => {
      const useCache = !bypass.current;
      bypass.current = false;
      const executionId = crypto.randomUUID();
      active.current = executionId;
      try {
        const data = await questionResults(
          item.id,
          { use_cache: useCache, execution_id: executionId },
          { signal },
        );
        return { ...data, sql: null };
      } catch (error) {
        if (accessLost(error)) client.setQueryData(key, null);
        throw error;
      } finally {
        if (active.current === executionId) active.current = undefined;
      }
    },
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    staleTime: Infinity,
    gcTime: 0,
  });
  const file = useMutation({
    retry: false,
    mutationFn: async (format: "csv" | "xlsx") => {
      const blob = await exportQuestion(item.id, { format });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download =
        (item.name.replace(/[<>:"/\\|?*]/g, "_") || "question") + "." + format;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
  });
  const revoked = accessLost(result.error) || accessLost(file.error);
  useEffect(() => {
    if (revoked) {
      if (accessLost(file.error))
        client.setQueryData(
          ["question-results", context.user.id, item.id],
          null,
        );
      void client.invalidateQueries({
        queryKey: ["question-editor", context.user.id, item.id],
      });
    }
  }, [client, context.user.id, item.id, revoked, file.error]);
  const data = !revoked ? result.data : undefined;
  const { settings, invalid } = restore({
    ...item,
    viz_settings: item.viz_settings ?? {},
  });
  const editable = questionAccess(context.user, item, context.sources).edit;
  function run() {
    if (result.isFetching) return;
    setCancelStatus(undefined);
    bypass.current = true;
    void result.refetch({ cancelRefetch: false });
  }

  async function stop() {
    const id = active.current;
    if (!id || cancelling.current) return;
    cancelling.current = true;
    setCancelStatus("pending");
    try {
      const status = await requestQueryCancellation(
        id,
        () => active.current === id,
      );
      if (active.current === id) setCancelStatus(status);
    } finally {
      cancelling.current = false;
    }
  }

  return (
    <main className="mx-auto min-w-0 max-w-[1500px] space-y-4 p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="wrap-anywhere text-2xl font-semibold">{item.name}</h1>
          {item.description && (
            <p className="wrap-anywhere mt-1 whitespace-pre-wrap text-muted-foreground">
              {item.description}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={run}
            disabled={result.isFetching || revoked}
          >
            {l("refresh")}
          </Button>
          {result.isFetching && context.user.role !== "viewer" && (
            <Button
              variant="outline"
              disabled={
                cancelStatus === "pending" || cancelStatus === "accepted"
              }
              onClick={() => void stop()}
            >
              {l("stop")}
            </Button>
          )}
          {editable && (
            <Button variant="outline" asChild>
              <Link to={context.editHref(item.id)}>{t("questionEdit")}</Link>
            </Button>
          )}
          {!revoked && context.user.role !== "viewer" && (
            <Button variant="outline" asChild>
              <Link
                to={
                  paths.dashboards +
                  "?" +
                  new URLSearchParams({ question: item.id }).toString()
                }
              >
                {l("addDashboard")}
              </Link>
            </Button>
          )}
          {!revoked && <QuestionActions item={item} context={context} />}
        </div>
      </header>
      {result.isFetching && (
        <p role="status">
          {cancelStatus === "accepted" ? l("stopping") : t("loading")}
        </p>
      )}
      {result.isFetching && cancelStatus === "cancelFailed" && (
        <Alert tone="warning">{l("cancelFailed")}</Alert>
      )}
      {result.isError && (
        <>
          <Problem
            error={result.error}
            retry={revoked ? undefined : run}
            message={
              result.error instanceof HttpError &&
              (result.error.status === 422 ||
                (result.error.status === 404 && !item.data_source_id))
                ? l("unavailable")
                : undefined
            }
          />
          {data && <p role="status">{l("previous")}</p>}
        </>
      )}
      {file.isError && <Problem error={file.error} />}
      {file.isSuccess && <p role="status">{l("exported")}</p>}
      {data && (
        <div className="min-w-0 space-y-3 rounded-lg border bg-surface p-4">
          <ResultMetadata data={data}>
            {settings.variant !== "table" && (
              <Button
                size="sm"
                variant="outline"
                aria-pressed={table}
                onClick={() => setTable((previous) => !previous)}
              >
                {variantLabel(table ? settings.variant : "table")}
              </Button>
            )}
            <div className="ml-auto flex gap-2" aria-label={l("export")}>
              {(["csv", "xlsx"] as const).map((format) => (
                <Button
                  key={format}
                  size="sm"
                  variant="outline"
                  disabled={file.isPending || result.isFetching}
                  onClick={() => {
                    if (!file.isPending) file.mutate(format);
                  }}
                >
                  {format.toUpperCase()}
                </Button>
              ))}
            </div>
            {file.isPending && <span role="status">{t("loading")}</span>}
          </ResultMetadata>
          {data.truncated && <Alert tone="warning">{l("truncated")}</Alert>}
          {invalid && <Alert tone="warning">{l("invalidViz")}</Alert>}
          {!data.rows.length ? (
            <p className="grid min-h-48 place-items-center">{l("empty")}</p>
          ) : (
            <Suspense fallback={<p role="status">{t("loading")}</p>}>
              <Renderer
                key={data.execution_id + ":" + table}
                data={data}
                settings={table ? defaults("table") : settings}
                locale={locale}
                theme={theme}
                height={460}
                title={settings.display.title || item.name}
                recover={() => setTable(true)}
              />
            </Suspense>
          )}
        </div>
      )}
    </main>
  );
}
