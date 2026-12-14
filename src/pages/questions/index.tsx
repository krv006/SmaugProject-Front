import { lazy, Suspense, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Link,
  generatePath,
  useLocation,
  useOutletContext,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { useTranslation } from "react-i18next";
import { canEdit, canQuery } from "@/core/auth";
import { paths, type Navigation } from "@/modules/navigation";
import {
  allowedQuestion,
  QueryWorkspace,
  questionData,
  questionList,
  readableSpec,
  tableData,
  transferKey,
  type Transfer,
} from "@/modules/query-builder";
import { readQuestion } from "@/shared/api";
import { Button } from "@/shared/ui/button";
import { Problem, useSchema } from "@/core/query";
const SqlWorkspace = lazy(async () => ({
  default: (await import("@/modules/sql-workspace")).SqlWorkspace,
}));

export default function QuestionPage({ fallback }: { fallback: ReactNode }) {
  const nav = useOutletContext<Navigation>();
  const [params] = useSearchParams();
  const location = useLocation();
  const client = useQueryClient();
  const { t } = useTranslation();
  const token =
    nav.route === "sql"
      ? params.get("transfer")
      : (params.get("resume") ?? location.key);
  const transfer = client.getQueryData<Transfer>(
    transferKey(nav.user.id, token),
  );
  if (nav.route === "sql") {
    const sources = (nav.sources.isSuccess ? nav.sources.data : []).filter(
      (source) => canQuery(nav.user, source, "sql"),
    );
    const requested = transfer?.value.data_source_id ?? params.get("source");
    if (
      (transfer || requested) &&
      !sources.some((source) => source.id === requested)
    )
      return (
        <p role="alert" className="p-6">
          {t("forbidden")}
        </p>
      );
    return (
      <Suspense
        fallback={
          <p role="status" className="p-6">
            {t("loading")}
          </p>
        }
      >
        <SqlWorkspace
          key={location.key}
          user={nav.user}
          sources={sources}
          collections={nav.items}
          initialSource={requested ?? undefined}
          initialSql={transfer?.value.sql}
          returnTo={transfer?.returnTo}
        />
      </Suspense>
    );
  }
  if (nav.route === "question")
    return <QuestionEntry nav={nav} fallback={fallback} />;
  return <BuilderEntry nav={nav} transfer={transfer} />;
}

function QuestionEntry({
  nav,
  fallback,
}: {
  nav: Navigation;
  fallback: ReactNode;
}) {
  const { id } = useParams();
  const { t } = useTranslation();
  const question = useQuery({
    queryKey: ["question-editor", nav.user.id, id],
    queryFn: ({ signal }) => readQuestion(id!, { signal }),
    enabled: !!id && nav.user.role !== "viewer" && nav.allowed.visual,
  });
  const item = question.isSuccess ? question.data : undefined;
  return (
    <>
      {fallback}
      {item &&
        (item.mode === "builder" ? item.query_spec : item.sql) &&
        canEdit(nav.user, item) &&
        nav.sources.data?.some(
          (s) =>
            s.id === item.data_source_id && canQuery(nav.user, s, item.mode),
        ) && (
          <Button asChild variant="outline" className="mx-6">
            <Link to={generatePath(paths.questionEdit, { id: item.id })}>
              {t("questionEdit")}
            </Link>
          </Button>
        )}
    </>
  );
}

function BuilderEntry({
  nav,
  transfer,
}: {
  nav: Navigation;
  transfer?: Transfer;
}) {
  const { key } = useLocation();
  const { id } = useParams();
  const [params] = useSearchParams();
  const { t } = useTranslation();
  const editing = nav.route === "questionEdit";
  const saved = useQuery({
    queryKey: ["question-editor", nav.user.id, id],
    enabled: editing && !!id && !transfer,
    queryFn: ({ signal }) => readQuestion(id!, { signal }),
  });
  const item = !transfer && editing && saved.isSuccess ? saved.data : undefined;
  const editable = item && item.mode === "builder" && canEdit(nav.user, item);
  const spec = editable ? readableSpec(item.query_spec) : undefined;
  const sources = (nav.sources.isSuccess ? nav.sources.data : []).filter((s) =>
    canQuery(nav.user, s, "builder"),
  );
  const source = sources.find(
    (s) => s.id === (editing ? item?.data_source_id : params.get("source")),
  );
  const tableId = editing
    ? spec?.success
      ? spec.data.source.table_id
      : undefined
    : params.get("table");
  const questionId =
    editing && spec?.success ? spec.data.source.question_id : undefined;
  const schema = useSchema(source, nav.user, !!tableId && !transfer);
  const questions = useQuery(
    questionList(nav.user, !!source && !!questionId && !transfer),
  );
  const data =
    source && schema.isSuccess
      ? schema.data.schemas.flatMap((group) =>
          group.tables
            .filter((table) => table.id === tableId)
            .map((table) => tableData(source, table, group.name)),
        )[0]
      : undefined;
  const q =
    source && questions.isSuccess
      ? questions.data.find(
          (q) =>
            q.id === questionId && q.id !== id && allowedQuestion(q, source),
        )
      : undefined;
  const initial = data ?? (q && source ? questionData(source, q) : undefined);
  const workspace = (
    <QueryWorkspace
      key={key}
      user={nav.user}
      sources={sources}
      collections={nav.items}
      initial={initial}
      initialSource={source?.id}
      savedQuestion={item}
      resume={transfer?.snapshot}
      sqlPath={paths.sql}
    />
  );

  if (transfer) return workspace;
  if (editing && saved.isPending)
    return (
      <p role="status" className="p-6">
        {t("loading")}
      </p>
    );
  if (editing && saved.isError)
    return (
      <div className="p-6">
        <Problem error={saved.error} retry={() => void saved.refetch()} />
      </div>
    );
  if (editing && item?.mode === "sql") {
    const sqlSources = (nav.sources.isSuccess ? nav.sources.data : []).filter(
      (source) => canQuery(nav.user, source, "sql"),
    );
    if (
      !item.sql ||
      !canEdit(nav.user, item) ||
      !sqlSources.some((s) => s.id === item.data_source_id)
    )
      return (
        <p role="alert" className="p-6">
          {t("forbidden")}
        </p>
      );
    return (
      <Suspense
        fallback={
          <p role="status" className="p-6">
            {t("loading")}
          </p>
        }
      >
        <SqlWorkspace
          key={key}
          user={nav.user}
          sources={sqlSources}
          collections={nav.items}
          initialSource={item.data_source_id ?? undefined}
          initialSql={item.sql}
          savedQuestion={item}
        />
      </Suspense>
    );
  }
  if (editing && (!editable || !source || !spec?.success))
    return (
      <p role="alert" className="p-6">
        {t("forbidden")}
      </p>
    );
  const dependency =
    tableId && source ? schema : questionId && source ? questions : null;
  if (dependency?.isPending)
    return (
      <p role="status" className="p-6">
        {t("loading")}
      </p>
    );
  if (dependency?.isError)
    return (
      <div className="p-6">
        <Problem
          error={dependency.error}
          retry={() => void dependency.refetch()}
        />
      </div>
    );
  if ((editing || tableId) && !initial)
    return (
      <>
        <p role="alert" className="px-6 pt-4">
          {t("forbidden")}
        </p>
        {editing ? null : workspace}
      </>
    );
  return workspace;
}
