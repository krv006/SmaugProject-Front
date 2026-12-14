import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { canEdit } from "@/core/auth";
import {
  collectionPath,
  hierarchy,
  CollectionSelector,
} from "@/core/collection";
import { dashboardList } from "@/core/dashboard";
import { Problem } from "@/core/query";
import type { CollectionOut, UserOut } from "@/shared/api";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import { DashboardActions } from "./management";
import { discover } from "./model";
import { useViewerLabels } from "./labels";

export function DashboardList({
  user,
  items,
  canCreate,
  questionId,
}: {
  user: UserOut;
  items: CollectionOut[];
  canCreate: boolean;
  questionId: string | null;
}) {
  const { t, l, v, locale } = useViewerLabels();
  const [search, setSearch] = useState("");
  const [collection, setCollection] = useState("");
  const [sort, setSort] = useState("name");
  const list = useQuery(dashboardList(user.id));
  const add = !!questionId && canCreate;
  const query = add
    ? "?" + new URLSearchParams({ question: questionId }).toString()
    : "";
  const accessible = (list.data ?? []).filter(
    (item) => !add || canEdit(user, item),
  );
  const matches = discover(accessible, search, collection, sort, locale);
  const tree = hierarchy(items);
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeZone: "Asia/Tashkent",
  });

  return (
    <main className="mx-auto min-w-0 max-w-[1500px] space-y-5 p-4 lg:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">
            {add ? l("chooseDashboard") : t("dashboards")}
          </h1>
          {!add && (
            <p className="text-sm text-muted-foreground">{v("discovery")}</p>
          )}
        </div>
        {canCreate && (
          <Button asChild>
            <Link to={"/dashboards/new" + query}>{t("newDashboard")}</Link>
          </Button>
        )}
      </header>
      <section
        className="space-y-3 rounded-lg border bg-surface p-4"
        aria-label={t("dashboards")}
      >
        <div className="flex flex-wrap items-end gap-3">
          <label className="grid min-w-[12rem] flex-1 gap-1 text-sm">
            {l("search")}
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <div className="min-w-0 max-w-full">
            <CollectionSelector
              items={items}
              destinations={items}
              value={collection}
              change={setCollection}
              emptyLabel={v("all")}
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            {v("sort")}
            <select
              className="h-9 rounded-md border bg-surface px-2"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="name">{l("name")}</option>
              <option value="updated">{v("updated")}</option>
            </select>
          </label>
        </div>
        {list.isFetching && (
          <p role="status" className="text-sm text-muted-foreground">
            {list.isPending ? t("loading") : v("refreshing")}
          </p>
        )}
        {list.isError ? (
          <Problem error={list.error} retry={() => void list.refetch()} />
        ) : (
          list.isSuccess &&
          (matches.length ? (
            <Table containerClassName="rounded-md border">
              <TableHeader>
                <TableRow>
                  <TableHead className="p-3">{l("name")}</TableHead>
                  <TableHead className="p-3">{t("collection")}</TableHead>
                  <TableHead className="p-3">{v("updated")}</TableHead>
                  {canCreate && !add && (
                    <TableHead className="p-3">
                      <span className="sr-only">{v("actions")}</span>
                    </TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {matches.map((dashboard) => {
                  const to = "/dashboards/" + dashboard.id;
                  return (
                    <TableRow key={dashboard.id}>
                      <TableCell className="min-w-36 p-3">
                        <Link
                          className="wrap-anywhere font-semibold hover:underline"
                          to={add ? to + "/edit" + query : to}
                        >
                          {dashboard.name}
                        </Link>
                        {dashboard.description && (
                          <p className="wrap-anywhere text-sm text-muted-foreground">
                            {dashboard.description}
                          </p>
                        )}
                      </TableCell>
                      <TableCell className="wrap-anywhere p-3">
                        {collectionPath(
                          tree,
                          dashboard.collection_id,
                          t("personal"),
                        ) || "—"}
                      </TableCell>
                      <TableCell className="p-3">
                        {Number.isFinite(Date.parse(dashboard.updated_at)) ? (
                          <time dateTime={dashboard.updated_at}>
                            {date.format(new Date(dashboard.updated_at))}
                          </time>
                        ) : (
                          "—"
                        )}
                      </TableCell>
                      {canCreate && !add && (
                        <TableCell className="p-3 text-right">
                          <DashboardActions
                            dashboard={dashboard}
                            user={user}
                            items={items}
                            edit={to + "/edit"}
                          />
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          ) : (
            <div className="grid justify-items-center gap-3 py-10">
              <p>
                {accessible.length
                  ? v("noMatches")
                  : canCreate
                    ? v("noDashboards")
                    : v("empty")}
              </p>
              {!!accessible.length && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch("");
                    setCollection("");
                  }}
                >
                  {v("reset")}
                </Button>
              )}
            </div>
          ))
        )}
      </section>
    </main>
  );
}
