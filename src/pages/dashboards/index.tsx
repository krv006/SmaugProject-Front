import { lazy, Suspense, useRef } from "react";
import {
  Link,
  useNavigate,
  useOutletContext,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { canEdit } from "@/core/auth";
import { Markdown, initialize, useDashboardRefresh } from "@/core/dashboard";
import { Problem } from "@/core/query";
import {
  MetadataForm,
  dashboardDetail,
  dashboardList,
  reconcile,
  useDashboardLabels,
} from "@/modules/dashboard-builder/entry";
import { paths, type Navigation } from "@/modules/navigation";
import { DashboardPreview } from "@/widgets/dashboard-workspace/preview";
import {
  createDashboard,
  readQuestion,
  type DashboardOut,
  type DashboardCreate,
  type QuestionOut,
} from "@/shared/api";
import { Button } from "@/shared/ui/button";

const Builder = lazy(async () => ({
  default: (await import("@/modules/dashboard-builder")).DashboardBuilder,
}));
const validId = (id: string) =>
  /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id);
const detailPath = (id: string) => "/dashboards/" + id;
const editPath = (id: string) => detailPath(id) + "/edit";

export default function Dashboards() {
  const nav = useOutletContext<Navigation>();
  const { id = "" } = useParams();
  const [params] = useSearchParams();
  const questionId = params.get("question");
  if (nav.route === "newDashboard")
    return (
      <Create
        nav={nav}
        collection={params.get("collection")}
        questionId={questionId}
      />
    );
  if (nav.route === "dashboard" || nav.route === "dashboardEdit")
    return (
      <Detail
        key={nav.user.id + ":" + id}
        nav={nav}
        id={id}
        questionId={questionId}
      />
    );
  return <Listing nav={nav} questionId={questionId} />;
}

function Loading() {
  const { t } = useDashboardLabels();
  return (
    <p className="p-5" role="status">
      {t("loading")}
    </p>
  );
}

function Listing({
  nav,
  questionId,
}: {
  nav: Navigation;
  questionId: string | null;
}) {
  const { t, l } = useDashboardLabels();
  const list = useQuery(dashboardList(nav.user.id));
  const add = !!questionId && nav.allowed.newDashboard;
  const query = add
    ? "?" + new URLSearchParams({ question: questionId }).toString()
    : "";
  const items =
    list.data?.filter((item) => !add || canEdit(nav.user, item)) ?? [];
  return (
    <main className="mx-auto max-w-[1500px] space-y-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">
          {add ? l("chooseDashboard") : t("dashboards")}
        </h1>
        {nav.allowed.newDashboard && (
          <Button asChild>
            <Link to={paths.newDashboard + query}>{t("newDashboard")}</Link>
          </Button>
        )}
      </div>
      {list.isPending ? (
        <Loading />
      ) : list.isError ? (
        <Problem error={list.error} retry={() => void list.refetch()} />
      ) : (
        <ul className="divide-y rounded-md border bg-surface">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-3 p-3"
            >
              <Link
                className="wrap-anywhere font-medium hover:underline"
                to={add ? editPath(item.id) + query : detailPath(item.id)}
              >
                {item.name}
              </Link>
              {!add && canEdit(nav.user, item) && (
                <Button variant="outline" asChild>
                  <Link to={editPath(item.id)}>{l("edit")}</Link>
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

function useOriginQuestion(nav: Navigation, questionId: string | null) {
  return useQuery({
    queryKey: ["question-editor", nav.user.id, questionId],
    queryFn: ({ signal }) => readQuestion(questionId!, { signal }),
    enabled: !!questionId && validId(questionId) && nav.allowed.newDashboard,
    retry: false,
  });
}

function Create({
  nav,
  collection,
  questionId,
}: {
  nav: Navigation;
  collection: string | null;
  questionId: string | null;
}) {
  const { t, l } = useDashboardLabels();
  const navigate = useNavigate();
  const client = useQueryClient();
  const lock = useRef(false);
  const question = useOriginQuestion(nav, questionId);
  const create = useMutation({
    retry: false,
    mutationFn: (body: DashboardCreate) => createDashboard(body),
    onSuccess: (dashboard) => {
      reconcile(client, nav.user.id, dashboard);
      void navigate(editPath(dashboard.id), { replace: true });
    },
    onSettled: () => {
      lock.current = false;
    },
  });
  if (nav.collections.isPending || (questionId && question.isFetching))
    return <Loading />;
  if (nav.collections.isError)
    return (
      <main className="p-5">
        <Problem
          error={nav.collections.error}
          retry={() => void nav.collections.refetch()}
        />
      </main>
    );
  if (questionId && !question.data)
    return (
      <main className="p-5">
        {question.error ? (
          <Problem
            error={question.error}
            retry={() => void question.refetch()}
          />
        ) : (
          l("unavailable")
        )}
      </main>
    );
  const collectionId =
    nav.items.find((item) => item.id === collection && canEdit(nav.user, item))
      ?.id ?? "";
  return (
    <main className="p-6">
      <h1 className="text-xl font-semibold">{t("dashboards")}</h1>
      <MetadataForm
        create
        initial={{
          name: "",
          description: "",
          collection_id: collectionId,
          refresh_interval: 0,
        }}
        items={nav.items}
        user={nav.user}
        pending={create.isPending}
        error={create.error}
        close={() => void navigate(paths.dashboards, { replace: true })}
        submit={(metadata) => {
          if (lock.current) return;
          lock.current = true;
          create.mutate({
            ...metadata,
            collection_id: metadata.collection_id || null,
            cards: question.data
              ? [
                  {
                    card_type: "viz",
                    question_id: question.data.id,
                    layout: { x: 0, y: 0, w: 6, h: 8 },
                  },
                ]
              : [],
          });
        }}
      />
    </main>
  );
}

function Detail({
  nav,
  id,
  questionId,
}: {
  nav: Navigation;
  id: string;
  questionId: string | null;
}) {
  const { t, l } = useDashboardLabels();
  const navigate = useNavigate();
  const editing = nav.route === "dashboardEdit";
  const detail = useQuery({
    ...dashboardDetail(nav.user.id, id),
    enabled: validId(id),
  });
  if (!validId(id))
    return (
      <main className="p-5">
        <h1>{l("notFound")}</h1>
      </main>
    );
  if (detail.isError)
    return (
      <main className="p-5">
        <Problem error={detail.error} retry={() => void detail.refetch()} />
      </main>
    );
  if (!detail.data) return <Loading />;
  if (editing && !canEdit(nav.user, detail.data))
    return (
      <main className="p-5" role="alert">
        {t("forbidden")}
      </main>
    );
  if (editing)
    return (
      <Editable
        dashboard={detail.data}
        nav={nav}
        questionId={questionId}
        close={() => void navigate(detailPath(id))}
      />
    );
  return <ReadOnly dashboard={detail.data} nav={nav} />;
}

function Editable({
  dashboard,
  nav,
  questionId,
  close,
}: {
  dashboard: DashboardOut;
  nav: Navigation;
  questionId: string | null;
  close: () => void;
}) {
  const { l } = useDashboardLabels();
  const navigate = useNavigate();
  const question = useOriginQuestion(nav, questionId);
  if (questionId && question.isFetching) return <Loading />;
  if (questionId && !question.data)
    return (
      <main className="p-5">
        {question.error ? (
          <Problem
            error={question.error}
            retry={() => void question.refetch()}
          />
        ) : (
          l("unavailable")
        )}
      </main>
    );
  return (
    <Suspense fallback={<Loading />}>
      <Builder
        key={dashboard.id}
        dashboard={dashboard}
        user={nav.user}
        items={nav.items}
        sources={nav.sources.isSuccess ? nav.sources.data : []}
        Preview={DashboardPreview}
        close={close}
        recovery={nav.allowed.visual ? paths.visual : undefined}
        initialQuestion={question.data as QuestionOut | undefined}
        onSaved={
          questionId
            ? () => void navigate(editPath(dashboard.id), { replace: true })
            : undefined
        }
      />
    </Suspense>
  );
}

function ReadOnly({
  dashboard,
  nav,
}: {
  dashboard: DashboardOut;
  nav: Navigation;
}) {
  const { l } = useDashboardLabels();
  const { cycle } = useDashboardRefresh(
    nav.user.id,
    dashboard.id,
    dashboard.refresh_interval,
  );
  const layouts = initialize(dashboard);
  return (
    <main className="min-w-0 space-y-4 p-6">
      <div className="flex flex-wrap justify-between gap-3">
        <div>
          <h1 className="wrap-anywhere text-xl font-semibold">
            {dashboard.name}
          </h1>
          {dashboard.description && (
            <p className="wrap-anywhere text-muted-foreground">
              {dashboard.description}
            </p>
          )}
        </div>
        {canEdit(nav.user, dashboard) && (
          <Button asChild>
            <Link to={editPath(dashboard.id)}>{l("edit")}</Link>
          </Button>
        )}
      </div>
      <div className="grid grid-cols-12 gap-3" style={{ gridAutoRows: 32 }}>
        {dashboard.cards.map((card, index) => {
          const layout = layouts.cards[index].value.layout;
          return (
            <article
              key={card.id}
              className="min-w-0 overflow-auto rounded-lg border bg-surface p-3"
              style={{
                gridColumn: layout.x + 1 + " / span " + layout.w,
                gridRow: layout.y + 1 + " / span " + layout.h,
              }}
            >
              {card.card_type === "text" ? (
                <Markdown text={card.text ?? ""} />
              ) : (
                <>
                  <h2 className="wrap-anywhere font-medium">
                    {card.question?.name ?? l("unavailable")}
                  </h2>
                  <DashboardPreview
                    dashboardId={dashboard.id}
                    userId={nav.user.id}
                    card={card}
                    filters={{}}
                    cycle={cycle}
                    height={Math.max(100, layout.h * 44 - 64)}
                  />
                </>
              )}
            </article>
          );
        })}
      </div>
    </main>
  );
}
