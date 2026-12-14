import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import {
  ChartNoAxesColumn,
  Folder,
  FolderInput,
  LayoutDashboard,
  Plus,
} from "lucide-react";
import { paths, type Navigation } from "@/modules/navigation";
import {
  CollectionMenu,
  DashboardMove,
  collectionRights,
  destinations,
  useCollectionLabels,
  type MenuAction,
} from "@/modules/collections";
import {
  QuestionManagementDialog,
  useQuestionLabels,
  type QuestionContext,
} from "@/modules/questions";
import { backendType, variants } from "@/core/visualization";
import { Problem } from "@/core/query";
import {
  readQuestion,
  type CollectionItems,
  type CollectionOut,
} from "@/shared/api";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/shared/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/shared/ui/table";

export function CollectionDetail({
  data,
  nav,
  items,
  refreshing,
  onAction,
}: {
  data: CollectionItems;
  nav: Navigation;
  items: CollectionOut[];
  refreshing: boolean;
  onAction: (action: MenuAction, item: CollectionOut) => void;
}) {
  const { l, t, locale } = useCollectionLabels();
  const { variantLabel } = useQuestionLabels();
  const navigate = useNavigate();
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [moving, setMoving] = useState<{ id: string; kind: string }>();
  const movingDashboard =
    moving?.kind === "dashboard"
      ? data.dashboards.find((item) => item.id === moving.id)
      : undefined;
  const canWrite = collectionRights(nav.user, data).writable;
  const canCreate = destinations(nav.user, items).some(
    (item) => item.id === data.id,
  );
  const name = data.is_personal && !data.parent_id ? t("personal") : data.name;
  const context: QuestionContext = {
    user: nav.user,
    collections: items,
    sources: [],
    href: (id) => "/questions/" + id,
    editHref: (id) => "/questions/" + id + "/edit",
    onDuplicate: (id) => void navigate("/questions/" + id),
    onDelete: () => {},
  };
  const rows = [
    ...(data.collections ?? []).map((item) => ({
      id: item.id,
      name: item.name,
      kind: "collection",
      date: null,
      viz: null,
      url: "/collections/" + item.id,
      Icon: Folder,
      item,
    })),
    ...(data.questions ?? []).map((item) => ({
      id: item.id,
      name: item.name,
      kind: "question",
      date: item.updated_at,
      viz: item.viz_type,
      url: "/questions/" + item.id,
      Icon: ChartNoAxesColumn,
      item: null,
    })),
    ...(data.dashboards ?? []).map((item) => ({
      id: item.id,
      name: item.name,
      kind: "dashboard",
      date: item.updated_at,
      viz: null,
      url: "/dashboards/" + item.id,
      Icon: LayoutDashboard,
      item: null,
    })),
  ].filter(
    (item) =>
      (filter === "all" || filter === item.kind) &&
      item.name
        .toLocaleLowerCase(locale)
        .includes(search.trim().toLocaleLowerCase(locale)),
  );
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "short",
    timeZone: "Asia/Tashkent",
  });
  const query = "?" + new URLSearchParams({ collection: data.id }).toString();
  return (
    <main className="mx-auto min-w-0 max-w-[1500px] space-y-5 p-6">
      <header className="flex flex-wrap justify-between gap-3">
        <div className="min-w-0">
          <h1 className="wrap-anywhere text-2xl font-semibold">{name}</h1>
          <p className="text-muted-foreground">
            {data.is_personal ? t("personal") : t("shared")}
          </p>
        </div>
        <div className="flex items-start gap-2">
          {canWrite &&
            (canCreate ||
              nav.allowed.visual ||
              nav.allowed.sql ||
              nav.allowed.newDashboard) && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button>
                    <Plus />
                    {t("create")}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {nav.allowed.visual && (
                    <DropdownMenuItem asChild>
                      <Link to={paths.visual + query}>{t("visual")}</Link>
                    </DropdownMenuItem>
                  )}
                  {nav.allowed.sql && (
                    <DropdownMenuItem asChild>
                      <Link to={paths.sql + query}>{t("sql")}</Link>
                    </DropdownMenuItem>
                  )}
                  {nav.allowed.newDashboard && (
                    <DropdownMenuItem asChild>
                      <Link to={paths.newDashboard + query}>
                        {t("newDashboard")}
                      </Link>
                    </DropdownMenuItem>
                  )}
                  {canCreate && (
                    <DropdownMenuItem onSelect={() => onAction("create", data)}>
                      {t("newCollection")}
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          <CollectionMenu
            item={data}
            items={items}
            user={nav.user}
            onAction={(action) => onAction(action, data)}
          />
        </div>
      </header>
      <div className="flex flex-wrap gap-3">
        <Input
          type="search"
          className="max-w-md"
          aria-label={l("content")}
          placeholder={l("content")}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <select
          aria-label={l("type")}
          className="rounded-md border bg-surface px-3"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
        >
          <option value="all">{l("all")}</option>
          <option value="collection">{t("collections")}</option>
          <option value="question">{t("questions")}</option>
          <option value="dashboard">{t("dashboards")}</option>
        </select>
        {(search || filter !== "all") && (
          <Button
            variant="outline"
            onClick={() => {
              setSearch("");
              setFilter("all");
            }}
          >
            {l("clear")}
          </Button>
        )}
      </div>
      {refreshing && <p role="status">{t("loading")}</p>}
      {!rows.length ? (
        <div className="rounded-lg border border-dashed p-8 text-center">
          <p>{search || filter !== "all" ? l("noResults") : l("empty")}</p>
          {!search &&
            filter === "all" &&
            canWrite &&
            (canCreate ||
              nav.allowed.visual ||
              nav.allowed.sql ||
              nav.allowed.newDashboard) && (
              <p className="mt-2 text-muted-foreground">{l("emptyWrite")}</p>
            )}
        </div>
      ) : (
        <div className="rounded-lg border bg-surface">
          <Table className="table-fixed">
            <TableHeader>
              <TableRow>
                <TableHead className="w-[47%]">{l("name")}</TableHead>
                <TableHead>{l("type")}</TableHead>
                <TableHead>{l("updated")}</TableHead>
                <TableHead className="w-40">
                  <span className="sr-only">{l("actions")}</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map(
                ({ id, name, kind, date: time, viz, url, Icon, item }) => (
                  <TableRow key={kind + id}>
                    <TableCell>
                      <Link
                        to={url}
                        className="flex min-w-0 items-center gap-2 font-medium hover:underline"
                      >
                        <Icon className="size-4 shrink-0 text-primary" />
                        <span className="wrap-anywhere whitespace-normal">
                          {name}
                        </span>
                      </Link>
                    </TableCell>
                    <TableCell className="whitespace-normal">
                      {t(kind)}
                      {viz && (
                        <span className="ml-2 text-muted-foreground">
                          {variantLabel(
                            variants.find(
                              (variant) => backendType[variant] === viz,
                            ) ?? "table",
                          )}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {time && Number.isFinite(Date.parse(time))
                        ? date.format(new Date(time))
                        : "—"}
                    </TableCell>
                    <TableCell>
                      {item ? (
                        <CollectionMenu
                          item={item}
                          items={items}
                          user={nav.user}
                          onAction={(action) => onAction(action, item)}
                        />
                      ) : (kind === "question" || kind === "dashboard") &&
                        canWrite ? (
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={l("moveContent") + " · " + name}
                          title={l("moveContent")}
                          onClick={() => setMoving({ id, kind })}
                        >
                          <FolderInput />
                        </Button>
                      ) : null}
                    </TableCell>
                  </TableRow>
                ),
              )}
            </TableBody>
          </Table>
        </div>
      )}
      {moving?.kind === "question" && (
        <MoveQuestion
          id={moving.id}
          context={context}
          close={() => setMoving(undefined)}
        />
      )}
      {movingDashboard && (
        <DashboardMove
          item={movingDashboard}
          collection={data}
          items={items}
          user={nav.user}
          close={() => setMoving(undefined)}
        />
      )}
    </main>
  );
}

function MoveQuestion({
  id,
  context,
  close,
}: {
  id: string;
  context: QuestionContext;
  close: () => void;
}) {
  const { t } = useCollectionLabels();
  const question = useQuery({
    queryKey: ["question-editor", context.user.id, id],
    queryFn: ({ signal }) => readQuestion(id, { signal }),
  });
  if (question.isSuccess && question.data.can_edit)
    return (
      <QuestionManagementDialog
        action="move"
        item={question.data}
        context={context}
        close={close}
      />
    );
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent>
        <DialogTitle>{t("question")}</DialogTitle>
        <DialogDescription>{t("collection")}</DialogDescription>
        {question.isError ? (
          <Problem
            error={question.error}
            retry={() => void question.refetch()}
          />
        ) : (
          <p role="status">
            {question.isPending ? t("loading") : t("forbidden")}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
