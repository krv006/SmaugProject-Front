import { useState } from "react";
import {
  Link,
  useNavigate,
  useOutletContext,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { Folder, User } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import {
  CollectionDialog,
  CollectionMenu,
  Permissions,
  collectionOptions,
  useCollectionLabels,
  type MenuAction,
} from "@/modules/collections";
import { paths, type Navigation } from "@/modules/navigation";
import { Problem } from "@/core/query";
import { HttpError, type CollectionOut } from "@/shared/api";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { CollectionDetail } from "./detail";

export default function CollectionsPage() {
  const nav = useOutletContext<Navigation>();
  const { id = "" } = useParams();
  return nav.route === "collection" ? (
    <DetailEntry key={id} nav={nav} id={id} />
  ) : (
    <Overview nav={nav} />
  );
}

function useCollectionAction(nav: Navigation) {
  const [selection, setSelection] = useState<{
    action: MenuAction;
    item?: CollectionOut;
  }>();
  const navigate = useNavigate();
  const close = () => setSelection(undefined);
  function dialog(items: CollectionOut[], parent?: string) {
    if (!selection) return null;
    const { action, item } = selection;
    if (action === "permissions" && item)
      return <Permissions item={item} userId={nav.user.id} close={close} />;
    if (action === "permissions") return null;
    return (
      <CollectionDialog
        action={action}
        item={action === "create" ? undefined : item}
        items={items}
        user={nav.user}
        parent={action === "create" ? (item?.id ?? parent) : undefined}
        close={close}
        done={(id) => {
          close();
          if (action === "delete" && nav.route === "collection") {
            const target = items.find(
              (candidate) => candidate.id === item?.parent_id,
            );
            void navigate(
              target ? "/collections/" + target.id : paths.collections,
              { replace: true },
            );
          }
          if (action === "create" && id)
            void navigate("/collections/" + id, {
              replace: nav.route === "newCollection",
            });
        }}
      />
    );
  }
  return { setSelection, dialog, close };
}

function DetailEntry({ nav, id }: { nav: Navigation; id: string }) {
  const { l, t } = useCollectionLabels();
  const valid =
    /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id) ||
    nav.items.some((item) => item.id === id);
  const detail = useQuery({
    ...collectionOptions(nav.user.id, id),
    enabled: valid,
  });
  const manage = useCollectionAction(nav);
  if (!valid && nav.collections.isPending)
    return (
      <main className="p-6" role="status">
        {t("loading")}
      </main>
    );
  if (
    !valid ||
    (detail.error instanceof HttpError && detail.error.status === 404)
  )
    return (
      <main className="space-y-3 p-6">
        <h1 className="text-xl font-semibold">{l("unavailable")}</h1>
        <Button variant="outline" asChild>
          <Link to={paths.collections}>{t("collections")}</Link>
        </Button>
      </main>
    );
  if (detail.isError)
    return (
      <main className="p-6">
        <Problem error={detail.error} retry={() => void detail.refetch()} />
      </main>
    );
  if (!detail.data)
    return (
      <main className="p-6" role="status">
        {t("loading")}
      </main>
    );
  const detailData = detail.data;
  const items = [detailData, ...nav.items.filter((item) => item.id !== id)];
  return (
    <>
      <CollectionDetail
        data={detailData}
        nav={nav}
        items={items}
        refreshing={detail.isFetching}
        onAction={(action, item) => manage.setSelection({ action, item })}
      />
      {manage.dialog(items)}
    </>
  );
}

function Overview({ nav }: { nav: Navigation }) {
  const { l, t, locale } = useCollectionLabels();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const manage = useCollectionAction(nav);
  const q = params.get("q") ?? "";
  const byName = (item: CollectionOut) =>
    item.name
      .toLocaleLowerCase(locale)
      .includes(q.trim().toLocaleLowerCase(locale));
  const root = nav.hierarchy.children.get(null) ?? [];
  const personal = root.find((item) => item.is_personal && !item.parent_id);
  const shared = (q.trim() ? nav.items : root).filter(
    (item) => !item.is_personal && byName(item),
  );
  const create = nav.route === "newCollection";
  return (
    <main className="mx-auto min-w-0 max-w-[1500px] space-y-5 p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{t("collections")}</h1>
          <p className="mt-1 text-muted-foreground">{l("intro")}</p>
        </div>
        {nav.allowed.newCollection && (
          <Button asChild>
            <Link to={paths.newCollection}>{t("newCollection")}</Link>
          </Button>
        )}
      </header>
      <div className="flex flex-wrap items-center gap-3">
        <Input
          type="search"
          className="max-w-md"
          aria-label={l("search")}
          placeholder={l("search")}
          value={q}
          onChange={(event) =>
            setParams(event.target.value ? { q: event.target.value } : {}, {
              replace: true,
            })
          }
        />
        {personal &&
          (!q ||
            byName(personal) ||
            t("personal")
              .toLocaleLowerCase(locale)
              .includes(q.toLocaleLowerCase(locale))) && (
            <Button variant="outline" asChild>
              <Link to={"/collections/" + personal.id}>
                <User />
                {t("personal")}
              </Link>
            </Button>
          )}
      </div>
      {nav.collections.isPending ? (
        <p role="status">{t("loading")}</p>
      ) : nav.collections.isError ? (
        <Problem
          error={nav.collections.error}
          retry={() => void nav.collections.refetch()}
        />
      ) : (
        <>
          {nav.collections.isFetching && <p role="status">{t("loading")}</p>}
          <section className="rounded-lg border bg-surface">
            <h2 className="border-b px-4 py-3 font-semibold">{t("shared")}</h2>
            {!shared.length ? (
              <p className="p-6 text-muted-foreground">
                {q ? l("noResults") : l("sharedEmpty")}
              </p>
            ) : (
              <ul>
                {shared.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 border-b px-4 py-2 last:border-b-0"
                  >
                    <Link
                      className="flex min-w-0 items-center gap-2 font-medium hover:underline"
                      to={"/collections/" + item.id}
                    >
                      <Folder className="size-4 shrink-0 text-primary" />
                      <span className="wrap-anywhere">{item.name}</span>
                    </Link>
                    <CollectionMenu
                      item={item}
                      items={nav.items}
                      user={nav.user}
                      onAction={(action) =>
                        manage.setSelection({ action, item })
                      }
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
      {create && nav.allowed.newCollection && (
        <CollectionDialog
          action="create"
          items={nav.items}
          user={nav.user}
          parent={params.get("parent") ?? undefined}
          close={() => void navigate(paths.collections, { replace: true })}
          done={(id) =>
            void navigate(id ? "/collections/" + id : paths.collections, {
              replace: true,
            })
          }
        />
      )}
      {manage.dialog(nav.items)}
    </main>
  );
}
