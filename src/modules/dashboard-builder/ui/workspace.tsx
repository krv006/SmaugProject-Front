import { useState, useRef, useLayoutEffect, type ComponentType } from "react";
import {
  useIsFetching,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { Link } from "react-router-dom";
import Grid, { type Layout as GridLayout } from "react-grid-layout/legacy";
import { Grip, MoreHorizontal, Plus, RefreshCw } from "lucide-react";
import "react-grid-layout/css/styles.css";
import "react-resizable/css/styles.css";
import {
  appendCard,
  cardLimit,
  cardQuestion,
  columns,
  filterLimit,
  fit,
  gutter,
  initialize,
  mappedFilters,
  Markdown,
  normalizeLayouts,
  payload,
  removeFilter,
  useDashboardRefresh,
  rowHeight,
  type ActiveFilters,
  type CardDraft,
} from "@/core/dashboard";
import { DiscardDraft, Problem, useDraftNavigation } from "@/core/query";
import {
  HttpError,
  updateDashboard,
  type CardOut,
  type CollectionOut,
  type DashboardOut,
  type DataSourceOut,
  type QuestionOut,
  type UserOut,
} from "@/shared/api";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { reconcile } from "../api/dashboard";
import { useDashboardLabels } from "../model/labels";
import { MarkdownDialog, MetadataForm, QuestionPicker } from "./dialogs";
import { ActiveFilterDialog, FilterDialog, MappingDialog } from "./filters";

export type CardPreviewProps = {
  dashboardId: string;
  userId: string;
  card: CardOut;
  filters: ActiveFilters;
  cycle: number;
  height: number;
};
type Open = {
  type: "pick" | "markdown" | "mapping" | "settings" | "filter" | "active";
  key?: string;
};

export function DashboardBuilder({
  dashboard,
  user,
  items,
  sources,
  Preview,
  close,
  recovery,
  initialQuestion,
  onSaved,
}: {
  dashboard: DashboardOut;
  user: UserOut;
  items: CollectionOut[];
  sources: DataSourceOut[];
  Preview: ComponentType<CardPreviewProps>;
  close: () => void;
  recovery?: string;
  initialQuestion?: QuestionOut;
  onSaved?: () => void;
}) {
  const { t, l } = useDashboardLabels();
  const client = useQueryClient();
  const [saved, setSaved] = useState(dashboard);
  const [draft, setDraft] = useState(() => {
    const initial = initialize(dashboard);
    return initialQuestion
      ? {
          ...initial,
          cards: appendCard(
            initial.cards,
            { card_type: "viz", question_id: initialQuestion.id },
            cardQuestion(initialQuestion),
          ),
        }
      : initial;
  });
  const [active, setActive] = useState<ActiveFilters>({});
  const { cycle, refresh } = useDashboardRefresh(
    user.id,
    saved.id,
    saved.refresh_interval,
  );
  const [open, setOpen] = useState<Open>();
  const [width, setWidth] = useState(0);
  const canvas = useRef<HTMLDivElement>(null);
  const lock = useRef(false);
  const busy =
    useIsFetching({ queryKey: ["dashboard-card", user.id, dashboard.id] }) > 0;
  const effectiveFilters: ActiveFilters = {
    ...Object.fromEntries(
      saved.filters.map((filter) => [filter.id, filter.default ?? null]),
    ),
    ...active,
  };
  const confirmed = initialize(saved);
  const original = payload(confirmed);
  const current = payload(draft);
  const dirty = JSON.stringify(current) !== JSON.stringify(original);
  const filtersChanged =
    JSON.stringify(current.filters) !== JSON.stringify(original.filters);
  const { blocker, leaving: leavingRef } = useDraftNavigation(dirty, false);
  const save = useMutation({
    retry: false,
    mutationFn: () =>
      updateDashboard(saved.id, {
        ...current,
        cards:
          JSON.stringify(current.cards) === JSON.stringify(original.cards)
            ? undefined
            : current.cards,
        filters: filtersChanged ? current.filters : undefined,
      }),
    onSuccess: (data) => {
      reconcile(client, user.id, data);
      setSaved(data);
      setDraft(initialize(data));
      setActive((previous) =>
        Object.fromEntries(
          Object.entries(previous).filter(([id]) =>
            data.filters.some((filter) => filter.id === id),
          ),
        ),
      );
      if (onSaved) {
        leavingRef.current = true;
        onSaved();
        window.setTimeout(() => {
          leavingRef.current = false;
        }, 0);
      }
    },
    onSettled: () => {
      lock.current = false;
    },
  });
  const revoked =
    save.error instanceof HttpError &&
    [401, 403].includes(save.error.status ?? 0);
  const disable = save.isPending || revoked;
  useLayoutEffect(() => {
    const node = canvas.current;
    if (!node) return;
    const observer = new ResizeObserver((entries) =>
      setWidth(Math.floor(entries[0].contentRect.width)),
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const card = open?.key
    ? draft.cards.find((item) => item.key === open.key)
    : undefined;
  const filter = open?.key
    ? draft.filters.find((item) => item.id === open.key)
    : undefined;
  const persistedFilter =
    filter && saved.filters.find((item) => item.id === filter.id);
  function editCard(key: string, change: (card: CardDraft) => CardDraft) {
    setDraft((previous) => ({
      ...previous,
      cards: previous.cards.map((item) =>
        item.key === key ? change(item) : item,
      ),
    }));
  }
  function updateLayout(layout: GridLayout) {
    setDraft((previous) => ({
      ...previous,
      cards: normalizeLayouts(
        previous.cards.map((card) => {
          const position = layout.find((row) => row.i === card.key);
          return position
            ? { ...card, value: { ...card.value, layout: fit(position) } }
            : card;
        }),
      ),
    }));
  }
  function pick(question: QuestionOut) {
    if (card)
      editCard(card.key, (old) => ({
        ...old,
        question: cardQuestion(question),
        value: { ...old.value, question_id: question.id, filter_mappings: {} },
      }));
    else
      setDraft((old) => ({
        ...old,
        cards: appendCard(
          old.cards,
          { card_type: "viz", question_id: question.id },
          cardQuestion(question),
        ),
      }));
    setOpen(undefined);
  }

  return (
    <main className="min-w-0 space-y-4 p-5">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
        <div className="min-w-48 flex-1 max-w-full">
          <h1 className="wrap-anywhere text-xl font-semibold">{draft.name}</h1>
          <p className="text-muted-foreground">
            {l("editing")}
            {dirty ? " · " + l("dirty") : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                disabled={disable || draft.cards.length >= cardLimit}
              >
                <Plus />
                {l("addCard")}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onSelect={() => setOpen({ type: "pick" })}>
                {l("savedQuestion")}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setOpen({ type: "markdown" })}>
                {l("markdown")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button
            variant="outline"
            disabled={disable || draft.filters.length >= filterLimit}
            onClick={() => setOpen({ type: "filter" })}
          >
            {l("addFilter")}
          </Button>
          <Button
            variant="outline"
            disabled={busy || disable}
            onClick={refresh}
          >
            <RefreshCw />
            {l("refresh")}
          </Button>
          <Button
            variant="outline"
            disabled={disable}
            onClick={() => setOpen({ type: "settings" })}
          >
            {l("settings")}
          </Button>
          <Button variant="ghost" disabled={save.isPending} onClick={close}>
            {l("cancel")}
          </Button>
          <Button
            disabled={!dirty || disable}
            onClick={() => {
              if (lock.current) return;
              lock.current = true;
              save.mutate();
            }}
          >
            {save.isPending ? t("loading") : l("save")}
          </Button>
        </div>
      </header>
      {save.isError && <Problem error={save.error} />}
      {!revoked && (
        <>
          {!!draft.filters.length && (
            <div className="flex flex-wrap gap-2">
              {draft.filters.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center rounded-md border bg-surface"
                >
                  <Button
                    variant="ghost"
                    disabled={
                      !saved.filters.some(
                        (old) => old.id === item.id && old.type === item.type,
                      ) || disable
                    }
                    onClick={() => setOpen({ type: "active", key: item.id })}
                  >
                    {item.name}
                    {active[item.id] ? " •" : ""}
                  </Button>
                  <Button
                    variant="ghost"
                    disabled={disable}
                    aria-label={l("configure") + " " + item.name}
                    onClick={() => setOpen({ type: "filter", key: item.id })}
                  >
                    <MoreHorizontal />
                  </Button>
                </div>
              ))}
            </div>
          )}
          {filtersChanged && (
            <p className="text-muted-foreground">{l("savedMapping")}</p>
          )}
          <div
            ref={canvas}
            className="min-w-0 [&_.react-grid-placeholder]:rounded-lg [&_.react-grid-placeholder]:bg-primary/40!"
          >
            {!draft.cards.length ? (
              <div className="grid min-h-72 place-content-center justify-items-center gap-4 rounded-xl border border-dashed bg-surface p-8 text-center">
                <p>{l("empty")}</p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    disabled={disable}
                    onClick={() => setOpen({ type: "pick" })}
                  >
                    {l("savedQuestion")}
                  </Button>
                  <Button
                    disabled={disable}
                    variant="outline"
                    onClick={() => setOpen({ type: "markdown" })}
                  >
                    {l("markdown")}
                  </Button>
                </div>
              </div>
            ) : (
              width > 0 && (
                <Grid
                  width={width}
                  cols={columns}
                  rowHeight={rowHeight}
                  margin={[gutter, gutter]}
                  containerPadding={[0, 0]}
                  compactType={null}
                  maxRows={10000}
                  isBounded
                  isDraggable={!disable}
                  isResizable={!disable}
                  draggableHandle=".dash-handle"
                  resizeHandles={["se", "e", "s"]}
                  layout={draft.cards.map(({ key, value }) => ({
                    i: key,
                    ...value.layout,
                    minW: 2,
                    minH: 3,
                    maxH: 100,
                  }))}
                  onDragStop={updateLayout}
                  onResizeStop={updateLayout}
                >
                  {draft.cards.map((item) => {
                    const persisted = saved.cards.find(
                      (value) => value.id === item.value.id,
                    );
                    const valid =
                      persisted &&
                      persisted.question_id === item.value.question_id;
                    const mappingChanged =
                      valid &&
                      JSON.stringify(persisted.filter_mappings) !==
                        JSON.stringify(item.value.filter_mappings ?? {});
                    const height =
                      item.value.layout.h * (rowHeight + gutter) - gutter - 44;
                    return (
                      <div
                        key={item.key}
                        className="flex min-w-0 flex-col overflow-hidden rounded-lg border bg-surface shadow-sm"
                      >
                        <div className="flex min-w-0 shrink-0 items-center gap-2 border-b px-2">
                          <button
                            aria-label={l("drag")}
                            className="dash-handle cursor-grab rounded p-1 touch-none"
                            disabled={disable}
                            onKeyDown={(event) => {
                              const delta = {
                                ArrowLeft: [-1, 0],
                                ArrowRight: [1, 0],
                                ArrowUp: [0, -1],
                                ArrowDown: [0, 1],
                              }[event.key];
                              if (!delta) return;
                              event.preventDefault();
                              setDraft((old) => ({
                                ...old,
                                cards: normalizeLayouts(
                                  old.cards.map((row) =>
                                    row.key !== item.key
                                      ? row
                                      : {
                                          ...row,
                                          value: {
                                            ...row.value,
                                            layout: fit({
                                              ...row.value.layout,
                                              x: row.value.layout.x + delta[0],
                                              y: row.value.layout.y + delta[1],
                                            }),
                                          },
                                        },
                                  ),
                                ),
                              }));
                            }}
                          >
                            <Grip className="size-4" />
                          </button>
                          <strong
                            className="min-w-0 flex-1 truncate"
                            title={item.question?.name}
                          >
                            {item.value.card_type === "text"
                              ? l("markdown")
                              : (item.question?.name ?? l("unavailable"))}
                          </strong>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                disabled={disable}
                                size="icon"
                                variant="ghost"
                                aria-label={l("cardActions")}
                              >
                                <MoreHorizontal />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              {item.value.card_type === "text" ? (
                                <DropdownMenuItem
                                  onSelect={() =>
                                    setOpen({ type: "markdown", key: item.key })
                                  }
                                >
                                  {l("textEdit")}
                                </DropdownMenuItem>
                              ) : (
                                <>
                                  {item.value.question_id && (
                                    <DropdownMenuItem asChild>
                                      <Link
                                        to={
                                          "/questions/" + item.value.question_id
                                        }
                                      >
                                        {l("open")}
                                      </Link>
                                    </DropdownMenuItem>
                                  )}
                                  <DropdownMenuItem
                                    onSelect={() =>
                                      setOpen({ type: "pick", key: item.key })
                                    }
                                  >
                                    {l("replace")}
                                  </DropdownMenuItem>
                                  {item.value.question_id &&
                                    draft.filters.length > 0 && (
                                      <DropdownMenuItem
                                        onSelect={() =>
                                          setOpen({
                                            type: "mapping",
                                            key: item.key,
                                          })
                                        }
                                      >
                                        {l("configure")}
                                      </DropdownMenuItem>
                                    )}
                                </>
                              )}
                              <DropdownMenuItem
                                disabled={
                                  draft.cards.length >= cardLimit ||
                                  (item.value.card_type === "viz" &&
                                    !item.value.question_id)
                                }
                                onSelect={() =>
                                  setDraft((old) => ({
                                    ...old,
                                    cards: appendCard(
                                      old.cards,
                                      { ...item.value, id: undefined },
                                      item.question,
                                    ),
                                  }))
                                }
                              >
                                {l("duplicate")}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onSelect={() =>
                                  setDraft((old) => ({
                                    ...old,
                                    cards: old.cards.filter(
                                      (row) => row.key !== item.key,
                                    ),
                                  }))
                                }
                              >
                                {l("remove")}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                        <div className="min-h-0 min-w-0 flex-1 overflow-auto">
                          {item.value.card_type === "text" ? (
                            <div className="p-3">
                              <Markdown text={item.value.text ?? ""} />
                            </div>
                          ) : valid ? (
                            <>
                              {mappingChanged && (
                                <p className="p-2 text-muted-foreground">
                                  {l("savedMapping")}
                                </p>
                              )}
                              <Preview
                                key={persisted.id + ":" + persisted.question_id}
                                dashboardId={saved.id}
                                userId={user.id}
                                card={persisted}
                                filters={mappedFilters(
                                  persisted.filter_mappings,
                                  effectiveFilters,
                                )}
                                cycle={cycle}
                                height={height}
                              />
                            </>
                          ) : (
                            <p className="p-3 text-muted-foreground">
                              {l("preview")}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </Grid>
              )
            )}
          </div>
          {open?.type === "pick" && (
            <QuestionPicker
              user={user}
              items={items}
              add={pick}
              recovery={recovery}
              close={() => setOpen(undefined)}
            />
          )}
          {open?.type === "markdown" && (
            <MarkdownDialog
              initial={card?.value.text ?? ""}
              close={() => setOpen(undefined)}
              save={(text) => {
                if (card)
                  editCard(card.key, (old) => ({
                    ...old,
                    value: { ...old.value, text },
                  }));
                else
                  setDraft((old) => ({
                    ...old,
                    cards: appendCard(
                      old.cards,
                      { card_type: "text", text },
                      null,
                    ),
                  }));
                setOpen(undefined);
              }}
            />
          )}
          {open?.type === "settings" && (
            <MetadataForm
              initial={draft}
              items={items}
              user={user}
              close={() => setOpen(undefined)}
              submit={(metadata) => {
                setDraft((old) => ({ ...old, ...metadata }));
                setOpen(undefined);
              }}
            />
          )}
          {open?.type === "filter" && (
            <FilterDialog
              filter={filter}
              close={() => setOpen(undefined)}
              remove={() => {
                if (filter) setDraft((old) => removeFilter(old, filter.id));
                setOpen(undefined);
              }}
              apply={(next) => {
                setDraft((old) => {
                  const base =
                    filter && filter.type !== next.type
                      ? removeFilter(old, filter.id)
                      : old;
                  return {
                    ...base,
                    filters: base.filters.some((row) => row.id === next.id)
                      ? base.filters.map((row) =>
                          row.id === next.id ? next : row,
                        )
                      : [...base.filters, next],
                  };
                });
                if (filter && filter.type !== next.type)
                  setActive((old) => {
                    const values = { ...old };
                    delete values[filter.id];
                    return values;
                  });
                setOpen(undefined);
              }}
            />
          )}
          {open?.type === "active" && persistedFilter && (
            <ActiveFilterDialog
              dashboardId={saved.id}
              userId={user.id}
              filter={persistedFilter}
              value={
                Object.hasOwn(active, persistedFilter.id)
                  ? active[persistedFilter.id]
                  : (persistedFilter.default ?? null)
              }
              apply={(value) => {
                setActive((old) => ({ ...old, [persistedFilter.id]: value }));
                setOpen(undefined);
              }}
              close={() => setOpen(undefined)}
            />
          )}
          {open?.type === "mapping" && card && (
            <MappingDialog
              card={card}
              filters={draft.filters}
              user={user}
              sources={sources}
              save={(filter_mappings) => {
                editCard(card.key, (old) => ({
                  ...old,
                  value: { ...old.value, filter_mappings },
                }));
                setOpen(undefined);
              }}
              close={() => setOpen(undefined)}
            />
          )}
        </>
      )}
      <DiscardDraft blocker={blocker} />
    </main>
  );
}
