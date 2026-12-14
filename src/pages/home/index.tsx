import { type ReactNode } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { CircleAlert, FolderLock, RefreshCw } from "lucide-react";
import { paths, restricted, type Navigation } from "@/modules/navigation";
import {
  HttpError,
  listFiles,
  listDashboards,
  listQuestions,
} from "@/shared/api";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";
import { cn } from "@/shared/lib/utils";
import { Actions } from "./actions";
import { Collections, Dashboards, Questions } from "./content";

function Failure({ query, label }: { query: UseQueryResult; label: string }) {
  const { t } = useTranslation();
  const id = query.error instanceof HttpError ? query.error.requestId : null;
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-3 rounded-lg border border-danger/25 bg-surface p-4"
    >
      <CircleAlert className="text-danger" size={18} />
      <div className="min-w-0 flex-1">
        <p className="font-medium">
          {label} · {t(restricted(query.error) ? "forbidden" : "loadFailed")}
        </p>
        {id && (
          <p className="break-all font-mono text-xs text-muted-foreground">
            {t("auth.id")} · {id}
          </p>
        )}
      </div>
      <Button
        variant="secondary"
        loading={query.isFetching}
        onClick={() => void query.refetch()}
      >
        <RefreshCw />
        {t("retry")}
      </Button>
    </div>
  );
}

function Section({
  kind,
  label,
  query,
  onboarding = false,
  children,
}: {
  kind: "questions" | "dashboards" | "collections";
  label: string;
  query: UseQueryResult;
  onboarding?: boolean;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const table = kind === "questions";
  return (
    <section
      aria-labelledby={"home-" + kind}
      aria-busy={query.isFetching}
      className={cn(
        "min-w-0",
        onboarding
          ? "rounded-lg border bg-surface p-5 space-y-3"
          : table
            ? "overflow-hidden rounded-lg border bg-surface"
            : "space-y-2.5",
      )}
    >
      <div
        className={cn(
          "flex items-center justify-between gap-3",
          table && !onboarding && "border-b px-4 py-3",
        )}
      >
        <h2 className="component-title" id={"home-" + kind}>
          {label}
        </h2>
        <Link
          to={paths[kind]}
          className="text-xs font-medium text-primary hover:underline"
        >
          {t(table ? "workspace.allQuestions" : "workspace.all")}
        </Link>
      </div>
      {query.isError && <Failure label={label} query={query} />}
      {onboarding ? (
        <div className="rounded-md border border-dashed bg-canvas/60 px-4 py-8 text-center space-y-1.5">
          <p className="font-medium">
            {t(table ? "workspace.noQuestions" : "workspace.noDashboards")}
          </p>
          <p className="text-secondary-text text-balance">
            {t(table ? "workspace.questionText" : "workspace.dashboardText")}
          </p>
        </div>
      ) : query.isPending ? (
        <div
          role="status"
          className={cn("grid gap-3", table ? "p-4" : "sm:grid-cols-3")}
        >
          <span className="sr-only">{t("loading")}</span>
          {[1, 2, 3].map((n) => (
            <Skeleton
              key={n}
              className={cn(
                "border rounded-lg",
                table ? "h-8" : kind === "dashboards" ? "h-28" : "h-11",
              )}
            />
          ))}
        </div>
      ) : (
        !restricted(query.error) && children
      )}
    </section>
  );
}

export default function HomePage() {
  const { t } = useTranslation();
  const { user, allowed, sources, collections } =
    useOutletContext<Navigation>();
  const { role, id } = user;
  const admin = role === "admin";
  const viewer = role === "viewer";
  const dashboards = useQuery({
    queryKey: ["dashboards", id],
    queryFn: ({ signal }) => listDashboards(undefined, { signal }),
  });
  const questions = useQuery({
    queryKey: ["questions", id],
    queryFn: ({ signal }) => listQuestions(undefined, { signal }),
  });
  const files = useQuery({
    queryKey: ["files", id],
    enabled: admin,
    queryFn: ({ signal }) => listFiles({ signal }),
  });
  const content = [dashboards, questions, collections];
  const checks = [
    ...content,
    ...(viewer ? [] : [sources]),
    ...(admin ? [files] : []),
  ];
  const failed = checks.filter((q) => q.isError);
  const folders = restricted(collections.error) ? [] : (collections.data ?? []);
  const names = new Map(
    folders.map((c) => [
      c.id,
      c.is_personal && !c.parent_id
        ? t("personal")
        : [t(c.is_personal ? "personal" : "shared"), c.name].join(" / "),
    ]),
  );
  const noQuestions = questions.data?.length === 0;
  const noDashboards = dashboards.data?.length === 0;
  // The server creates a personal root on the first collection list request.
  if (
    viewer &&
    content.every((q) => q.isSuccess) &&
    noQuestions &&
    noDashboards &&
    folders.every((c) => c.is_personal && !c.parent_id)
  ) {
    return (
      <main className="grid min-h-full place-items-center p-6">
        <div className="max-w-[480px] space-y-4 rounded-lg border bg-surface p-8 text-center">
          <FolderLock className="mx-auto size-10 rounded-lg bg-primary-subtle p-2 text-primary" />
          <h1 className="text-lg font-semibold tracking-tight">
            {t("workspace.noContent")}
          </h1>
          <p className="text-secondary-text">{t("workspace.contact")}</p>
          <Button
            variant="secondary"
            loading={content.some((q) => q.isFetching)}
            onClick={() => content.forEach((q) => void q.refetch())}
          >
            <RefreshCw />
            {t("workspace.refresh")}
          </Button>
        </div>
      </main>
    );
  }
  const ready = admin && checks.every((q) => q.isSuccess);
  const imported = files.data?.some((f) => f.status === "ready" && f.table_id);
  const connected = imported || sources.data?.some((s) => s.engine !== "files");
  const first =
    ready && noQuestions && noDashboards && !connected && !files.data?.length;
  // Suggest the next action from available metadata, never infer a visit to Explorer.
  let step = 0;
  if (ready && noDashboards) {
    if (!connected) step = 1;
    else if (!noQuestions) step = 4;
    else if (
      allowed.visual &&
      (imported ||
        sources.data?.some(
          (s) => s.engine !== "files" && s.sync_status === "ok",
        ))
    )
      step = 3;
    else step = 2;
  }
  const together = step > 0 && noQuestions;
  return (
    <main className="p-6">
      <div className="mx-auto max-w-[1120px] space-y-6">
        {failed.length > 0 && (
          <div
            role="status"
            className="flex flex-wrap items-center gap-3 rounded-lg border border-warning/30 bg-warning-bg px-4 py-2 text-warning"
          >
            <CircleAlert size={16} />
            <span className="flex-1">
              {t(
                failed.length === checks.length
                  ? "workspace.failed"
                  : "workspace.partial",
              )}
            </span>
            <Button
              loading={failed.some((q) => q.isFetching)}
              variant="secondary"
              className="text-foreground"
              onClick={() => failed.forEach((q) => void q.refetch())}
            >
              {t("workspace.retryFailed")}
            </Button>
          </div>
        )}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="page-title">
              {t(first ? "workspace.welcome" : "home")}
            </h1>
            {first && (
              <span className="rounded-md bg-elevated px-2 py-1 text-xs text-secondary-text">
                {t("workspace.noSource")}
              </span>
            )}
            {role === "analyst" && (
              <span className="text-xs text-muted-foreground">
                {t("workspace.analyst")}
              </span>
            )}
          </div>
          {(viewer || first) && (
            <p className="text-secondary-text">
              {t(viewer ? "workspace.viewer" : "workspace.intro")}
            </p>
          )}
          {!viewer && !step && <Actions allowed={allowed} step={0} />}
          {!viewer && sources.isError && (
            <Failure label={t("sources")} query={sources} />
          )}
          {admin && files.isError && (
            <Failure label={t("files")} query={files} />
          )}
        </div>
        {!!step && <Actions allowed={allowed} step={step} />}
        <div className={together ? "grid gap-5 md:grid-cols-2" : "space-y-6"}>
          <Section
            onboarding={together}
            kind="dashboards"
            label={t("dashboards")}
            query={dashboards}
          >
            {dashboards.data && (
              <Dashboards rows={dashboards.data} role={role} names={names} />
            )}
          </Section>
          <Section
            kind="questions"
            onboarding={together}
            label={t("workspace.saved")}
            query={questions}
          >
            {questions.data && (
              <Questions
                rows={questions.data}
                analyst={role === "analyst"}
                names={names}
              />
            )}
          </Section>
        </div>
        <Section
          kind="collections"
          label={t(admin ? "collections" : "workspace.permitted")}
          query={collections}
        >
          {collections.data && <Collections rows={folders} role={role} />}
        </Section>
      </div>
    </main>
  );
}
