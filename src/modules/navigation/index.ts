import { useQuery } from "@tanstack/react-query";
import { matchPath, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { canEdit, canQuery, hasRole } from "@/core/auth";
import {
  HttpError,
  listCollections,
  listDataSources,
  readDashboard,
  readQuestion,
  type CollectionOut,
  type DashboardOut,
  type QuestionOut,
  type UserOut,
} from "@/shared/api";

export const paths = {
  home: "/",
  questions: "/questions",
  dashboards: "/dashboards",
  collections: "/collections",
  newCollection: "/collections/new",
  collection: "/collections/:id",
  visual: "/questions/new",
  sql: "/questions/sql",
  question: "/questions/:id",
  questionEdit: "/questions/:id/edit",
  newDashboard: "/dashboards/new",
  dashboard: "/dashboards/:id",
  explorer: "/data",
  files: "/files",
  upload: "/files/import",
  file: "/files/:id",
  administration: "/admin",
  users: "/admin/users",
  groups: "/admin/groups",
  permissions: "/admin/permissions",
  sources: "/admin/sources",
  connect: "/admin/sources/new",
  source: "/admin/sources/:id",
  profile: "/profile",
} as const;
export type Destination = keyof typeof paths;
export type Crumb = { name: string; to: string };
export function restricted(error: unknown) {
  return (
    error instanceof HttpError && (error.status === 403 || error.status === 404)
  );
}

export function ancestors(items: CollectionOut[], id: string | null) {
  const trail: CollectionOut[] = [];
  while (id && trail.length < 10) {
    const item = items.find((row) => row.id === id);
    if (!item || trail.includes(item)) break;
    trail.unshift(item);
    id = item.parent_id;
  }
  return trail;
}

export function useNavigation(user: UserOut) {
  const { pathname, search } = useLocation();
  const { t } = useTranslation();
  const route = (Object.keys(paths) as Destination[]).find((key) =>
    matchPath(paths[key], pathname),
  )!;
  const id = matchPath(paths[route], pathname)?.params.id;
  const author = hasRole(user, ["admin", "analyst"]);
  const admin = hasRole(user, ["admin"]);
  const collections = useQuery({
    queryKey: ["collections", user.id],
    queryFn: ({ signal }) => listCollections({ signal }),
  });
  const sources = useQuery({
    queryKey: ["data-sources", user.id],
    enabled: author,
    queryFn: ({ signal }) => listDataSources({ signal }),
  });
  const items = collections.isError ? [] : (collections.data ?? []);
  const grants = sources.isError ? [] : (sources.data ?? []);
  const allowed: Record<Destination, boolean> = {
    home: true,
    questions: true,
    dashboards: true,
    collections: true,
    collection: true,
    question: true,
    dashboard: true,
    profile: true,
    explorer: author,
    files: author,
    file: author,
    upload: author,
    newDashboard: author,
    newCollection:
      admin ||
      items.some(
        (item) => canEdit(user, item) && ancestors(items, item.id).length < 10,
      ),
    visual: grants.some((source) => canQuery(user, source, "builder")),
    questionEdit: grants.some((source) => canQuery(user, source, "builder")),
    sql: grants.some((source) => canQuery(user, source, "sql")),
    administration: admin,
    sources: admin,
    connect: admin,
    source: admin,
    users: admin,
    groups: admin,
    permissions: admin,
  };
  const detail = useQuery<QuestionOut | DashboardOut>({
    queryKey:
      route === "question"
        ? ["question-editor", user.id, id]
        : ["navigation", user.id, route, id],
    enabled: !!id && (route === "question" || route === "dashboard"),
    queryFn: ({ signal }) =>
      route === "question"
        ? readQuestion(id!, { signal })
        : readDashboard(id!, { signal }),
  });
  const resource = detail.isError ? undefined : detail.data;
  const activeCollection =
    route === "collection" ? id : resource?.collection_id;
  const chain = ancestors(items, activeCollection ?? null);
  const crumbs: Crumb[] = [];
  const add = (key: Destination) =>
    crumbs.push({ name: t(key), to: paths[key] });
  if (chain.length) {
    add("collections");
    if (!chain[0].is_personal)
      crumbs.push({
        name: t("shared"),
        to: paths.collections + "?scope=shared",
      });
    for (const node of chain)
      crumbs.push({
        name: node.is_personal && !node.parent_id ? t("personal") : node.name,
        to: "/collections/" + node.id,
      });
  } else {
    if (pathname.startsWith("/admin/")) add("administration");
    if (route === "connect" || route === "source") add("sources");
    if (route === "upload" || route === "file") add("files");
    if (
      route === "question" ||
      route === "questionEdit" ||
      route === "visual" ||
      route === "sql"
    )
      add("questions");
    if (route === "dashboard" || route === "newDashboard") add("dashboards");
    if (route === "collection" || route === "newCollection") add("collections");
  }
  if (
    route === "collections" &&
    new URLSearchParams(search).get("scope") === "shared"
  ) {
    add("collections");
    crumbs.push({ name: t("shared"), to: pathname + search });
  } else if (route !== "collection" || !chain.length)
    crumbs.push({
      name:
        route === "source"
          ? (grants.find((s) => s.id === id)?.name ?? t("sources"))
          : (resource?.name ?? t(route)),
      to: pathname,
    });
  const dependency =
    route === "collection" || (route === "newCollection" && author && !admin)
      ? collections
      : author &&
          (route === "sql" || route === "visual" || route === "questionEdit")
        ? sources
        : route === "question" || route === "dashboard"
          ? detail
          : null;
  return {
    user,
    sources,
    allowed,
    collections,
    items,
    chain,
    crumbs,
    route,
    dependency,
    denied:
      !(route === "visual"
        ? author
        : route === "sql" && admin && grants.length === 0
          ? true
          : allowed[route]) ||
      (route === "collection" && !chain.length),
  };
}
export type Navigation = ReturnType<typeof useNavigation>;
