import { useState, type ComponentType } from "react";
import { useIsFetching } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { RefreshCw } from "lucide-react";
import { canEdit } from "@/core/auth";
import { hierarchy } from "@/core/collection";
import {
  ActiveFilterDialog,
  intervals,
  Markdown,
  mappedFilters,
  useDashboardRefresh,
  rowHeight,
  gutter,
  type ActiveFilters,
} from "@/core/dashboard";
import type {
  CardOut,
  CollectionOut,
  DashboardOut,
  UserOut,
} from "@/shared/api";
import { Button } from "@/shared/ui/button";
import { DashboardActions } from "./management";
import {
  cardsInReadingOrder,
  readFilters,
  validatedValue,
  writeFilters,
} from "./model";
import { useViewerLabels } from "./labels";

export type ViewerCardProps = {
  dashboardId: string;
  userId: string;
  card: CardOut;
  filters: ActiveFilters;
  cycle: number;
  height: number;
};

export function DashboardViewer({
  dashboard,
  user,
  items,
  Card,
}: {
  dashboard: DashboardOut;
  user: UserOut;
  items: CollectionOut[];
  Card: ComponentType<ViewerCardProps>;
}) {
  const { l, t, v } = useViewerLabels();
  const [params, setParams] = useSearchParams();
  const overrides = readFilters(params, dashboard.filters);
  const [filterId, setFilter] = useState<string>();
  const [session, setSession] = useState<number>();
  const busy =
    useIsFetching({ queryKey: ["dashboard-card", user.id, dashboard.id] }) > 0;
  const { cycle, refresh } = useDashboardRefresh(
    user.id,
    dashboard.id,
    session ?? dashboard.refresh_interval,
  );
  const active = dashboard.filters.find((filter) => filter.id === filterId);
  const edit = "/dashboards/" + dashboard.id + "/edit";
  const filterQuery = writeFilters(new URLSearchParams(), overrides).toString();
  const cards = cardsInReadingOrder(dashboard);
  return (
    <main className="min-w-0 space-y-4 p-4 xl:p-6">
      <nav
        aria-label={t("collection")}
        className="flex flex-wrap gap-2 text-sm text-muted-foreground"
      >
        <Link className="hover:underline" to="/dashboards">
          {t("dashboards")}
        </Link>
        {hierarchy(items)
          .trail(dashboard.collection_id)
          .path.map((item) => (
            <span className="wrap-anywhere" key={item.id}>
              /{" "}
              <Link className="hover:underline" to={"/collections/" + item.id}>
                {item.is_personal && !item.parent_id
                  ? t("personal")
                  : item.name}
              </Link>
            </span>
          ))}
      </nav>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="wrap-anywhere text-2xl font-semibold">
            {dashboard.name}
          </h1>
          {dashboard.description && (
            <p className="wrap-anywhere text-muted-foreground">
              {dashboard.description}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            disabled={busy || !cards.some(({ card }) => card.question)}
            onClick={refresh}
          >
            <RefreshCw size={16} />
            {busy ? v("refreshing") : v("refresh")}
          </Button>
          <label className="flex flex-wrap items-center gap-2 text-sm">
            {v("auto")}
            <select
              className="h-9 rounded-md border bg-surface px-2"
              value={session ?? ""}
              onChange={(e) =>
                setSession(
                  e.target.value === "" ? undefined : Number(e.target.value),
                )
              }
            >
              <option value="">
                {v("savedInterval")} · {dashboard.refresh_interval || l("off")}
              </option>
              {intervals.map((value) => (
                <option value={value} key={value}>
                  {value ? value + " " + l("minutes") : l("off")}
                </option>
              ))}
            </select>
          </label>
          {canEdit(user, dashboard) && (
            <Button asChild>
              <Link
                to={edit + (filterQuery ? "?" + filterQuery : "")}
                state={{ fromDashboardViewer: true }}
              >
                {l("edit")}
              </Link>
            </Button>
          )}
          <DashboardActions
            dashboard={dashboard}
            user={user}
            items={items}
            viewing
          />
        </div>
      </header>
      {!!dashboard.filters.length && (
        <section
          aria-label={v("filters")}
          className="flex flex-wrap gap-2 rounded-lg border bg-surface p-3"
        >
          {dashboard.filters.map((filter) => {
            const value = Object.hasOwn(overrides, filter.id)
              ? overrides[filter.id]
              : filter.default;
            const mapped = dashboard.cards.filter(
              (card) => card.question && card.filter_mappings[filter.id],
            ).length;
            const total = dashboard.cards.filter(
              (card) => card.question,
            ).length;
            return (
              <Button
                variant={value ? "secondary" : "outline"}
                key={filter.id}
                className="h-auto max-w-full flex-wrap whitespace-normal text-left"
                onClick={() => setFilter(filter.id)}
              >
                <span className="wrap-anywhere">
                  {filter.name}
                  {value ? " · " + String(value.value ?? v("active")) : ""}
                </span>
                <span className="text-xs text-muted-foreground">
                  {v("mapped")} {mapped}/{total}
                </span>
              </Button>
            );
          })}
          {!!Object.keys(overrides).length && (
            <Button
              variant="ghost"
              onClick={() => setParams(writeFilters(params, {}))}
            >
              {v("reset")}
            </Button>
          )}
        </section>
      )}
      {active && (
        <ActiveFilterDialog
          key={active.id}
          filter={active}
          dashboardId={dashboard.id}
          userId={user.id}
          value={
            Object.hasOwn(overrides, active.id)
              ? overrides[active.id]
              : (active.default ?? null)
          }
          close={() => setFilter(undefined)}
          apply={(candidate) => {
            const value = validatedValue(active.type, candidate);
            if (value === undefined) return;
            setParams(
              writeFilters(params, { ...overrides, [active.id]: value }),
            );
            setFilter(undefined);
          }}
        />
      )}
      {!cards.length && (
        <p className="rounded-lg border bg-surface p-8 text-center text-muted-foreground">
          {v("emptyCards")}
        </p>
      )}
      <div className="grid min-w-0 grid-cols-1 gap-3 min-[900px]:grid-cols-2 min-[1200px]:auto-rows-[32px] min-[1200px]:grid-cols-12">
        {cards.map(({ card, layout }) => (
          <article
            key={card.id}
            data-dashboard-card={card.id}
            className="min-w-0 overflow-auto rounded-lg border bg-surface p-3 min-[900px]:[grid-column:span_var(--tablet-span)] min-[1200px]:[grid-column:var(--card-column)] min-[1200px]:[grid-row:var(--card-row)]"
            style={
              {
                "--tablet-span": layout.w > 6 ? 2 : 1,
                "--card-column": layout.x + 1 + " / span " + layout.w,
                "--card-row": layout.y + 1 + " / span " + layout.h,
              } as React.CSSProperties
            }
          >
            {card.card_type === "text" ? (
              <Markdown text={card.text ?? ""} />
            ) : (
              <Card
                dashboardId={dashboard.id}
                userId={user.id}
                card={card}
                filters={mappedFilters(card.filter_mappings, overrides)}
                cycle={cycle}
                height={Math.max(100, layout.h * (rowHeight + gutter) - 64)}
              />
            )}
          </article>
        ))}
      </div>
    </main>
  );
}
