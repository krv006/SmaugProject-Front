import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/core/auth";
import { Permissions as CollectionPermissions } from "@/modules/collections";
import {
  external,
  Permissions as SourcePermissions,
} from "@/modules/data-sources";
import { HttpError, listCollections, listDataSources } from "@/shared/api";
import { Button } from "@/shared/ui/button";

export function Access() {
  const { t } = useTranslation();
  const { session } = useAuth();
  const [kind, setKind] = useState<"collections" | "sources">("collections");
  const [id, setId] = useState("");
  const [open, setOpen] = useState(false);
  const userId = session.status === "authenticated" ? session.user.id : "";
  const collections = useQuery({
    queryKey: ["collections", userId],
    queryFn: ({ signal }) => listCollections({ signal }),
    enabled: kind === "collections",
  });
  const sources = useQuery({
    queryKey: ["administration", userId, "sources"],
    queryFn: ({ signal }) => listDataSources({ signal }),
    enabled: kind === "sources",
  });
  const result = kind === "collections" ? collections : sources;
  const collection =
    kind === "collections"
      ? collections.data?.find((item) => item.id === id && !item.is_personal)
      : undefined;
  const source =
    kind === "sources"
      ? sources.data?.find((item) => item.id === id)
      : undefined;
  const supportedSource = source && external(source) ? source : undefined;
  const entries =
    kind === "collections"
      ? collections.data?.filter((item) => !item.is_personal)
      : sources.data;
  const restricted =
    result.error instanceof HttpError &&
    [401, 403].includes(result.error.status ?? 0);

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">{t("permissions")}</h1>
      <p>{t("adm.permissionHint")}</p>
      <div className="flex flex-wrap gap-2">
        {(["collections", "sources"] as const).map((key) => (
          <Button
            key={key}
            variant={kind === key ? "default" : "outline"}
            aria-pressed={kind === key}
            onClick={() => {
              setKind(key);
              setId("");
              setOpen(false);
            }}
          >
            {t(key)}
          </Button>
        ))}
      </div>
      {result.isPending && <p role="status">{t("loading")}</p>}
      {result.isError && (
        <div role="alert" className="flex items-center gap-3">
          {t(restricted ? "forbidden" : "adm.failed")}{" "}
          <Button variant="outline" onClick={() => void result.refetch()}>
            {t("retry")}
          </Button>
        </div>
      )}
      {!restricted && !!entries?.length && (
        <div className="flex flex-wrap gap-2">
          <select
            aria-label={t(kind)}
            value={id}
            onChange={(event) => setId(event.target.value)}
            className="max-w-full rounded-md border bg-background px-3"
          >
            <option value="">{t(kind)}</option>
            {entries.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.name}
              </option>
            ))}
          </select>
          <Button
            disabled={!collection && !supportedSource}
            onClick={() => setOpen(true)}
          >
            {t("permissions")}
          </Button>
        </div>
      )}
      {!restricted && entries?.length === 0 && <p>{t("adm.noMatch")}</p>}
      {!restricted && open && collection && (
        <CollectionPermissions
          item={collection}
          userId={userId}
          close={() => setOpen(false)}
        />
      )}
      {!restricted && open && supportedSource && (
        <SourcePermissions
          source={supportedSource}
          close={() => setOpen(false)}
        />
      )}
    </section>
  );
}
