import { lazy, Suspense, useRef } from "react";
import {
  useNavigate,
  useLocation,
  useOutletContext,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { canEdit } from "@/core/auth";
import {
  dashboardDetail,
  reconcile,
  useDashboardLabels,
} from "@/core/dashboard";
import { DashboardList, DashboardViewer } from "@/modules/dashboard-viewer";
import { Problem } from "@/core/query";
import { MetadataForm } from "@/modules/dashboard-builder/entry";
import { paths, type Navigation } from "@/modules/navigation";
import {
  DashboardPreview,
  ViewerCard,
} from "@/widgets/dashboard-workspace/preview";
import {
  createDashboard,
  readQuestion,
  type DashboardOut,
  type DashboardCreate,
  type QuestionOut,
} from "@/shared/api";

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
  return (
    <DashboardList
      user={nav.user}
      items={nav.items}
      canCreate={nav.allowed.newDashboard}
      questionId={questionId}
    />
  );
}

function Loading() {
  const { t } = useDashboardLabels();
  return (
    <p className="p-5" role="status">
      {t("loading")}
    </p>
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
  const location = useLocation();
  const [params] = useSearchParams();
  const filterParams = new URLSearchParams(
    [...params].filter(([key]) => key.startsWith("filter.")),
  ).toString();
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
  const returnPath = detailPath(id) + (filterParams ? "?" + filterParams : "");
  if (editing)
    return (
      <Editable
        dashboard={detail.data}
        nav={nav}
        questionId={questionId}
        close={() => void navigate(returnPath)}
        afterSave={
          location.state?.fromDashboardViewer === true && !questionId
            ? () => void navigate(returnPath, { replace: true })
            : undefined
        }
      />
    );
  return (
    <DashboardViewer
      dashboard={detail.data}
      user={nav.user}
      items={nav.items}
      Card={ViewerCard}
    />
  );
}

function Editable({
  dashboard,
  nav,
  questionId,
  close,
  afterSave,
}: {
  dashboard: DashboardOut;
  nav: Navigation;
  questionId: string | null;
  close: () => void;
  afterSave?: () => void;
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
            : afterSave
        }
      />
    </Suspense>
  );
}
