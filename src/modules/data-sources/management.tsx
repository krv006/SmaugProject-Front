import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  listGroups,
  readPermissions,
  replacePermissions,
  deleteDataSource,
  AccessLevel,
} from "@/shared/api";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/shared/ui/dialog";
import { Alert } from "@/shared/ui/feedback";
import { errorKey } from "./model";
import { Button } from "@/shared/ui/button";
import { useLabels } from "./labels";
import { selectClass, Failure } from "./common";
import type { Source } from "./model";
import { refresh } from "./state";

type Props = { source: Source; close: () => void };
export function Permissions({ source, close }: Props) {
  const { id } = source;
  const { t, l } = useLabels();
  const client = useQueryClient();
  const groups = useQuery({
    queryKey: ["groups"],
    queryFn: ({ signal }) => listGroups({ signal }),
    staleTime: 0,
  });
  const queryKey = ["source", id, "permissions"];
  const grants = useQuery({
    queryKey,
    queryFn: ({ signal }) => readPermissions(id, { signal }),
    staleTime: 0,
  });
  const [edits, setEdits] = useState<Record<string, AccessLevel>>({});
  const levels = new Map(grants.data?.map((row) => [row.group_id, row.level]));
  const level = (key: string) => edits[key] ?? levels.get(key) ?? "none";
  const save = useMutation({
    mutationFn: () =>
      replacePermissions(id, {
        permissions: Array.from(
          new Set([...levels.keys(), ...Object.keys(edits)]),
        ).map((group_id) => ({ group_id, level: level(group_id) })),
      }),
    onSuccess: (data) => {
      client.setQueryData(queryKey, data);
      refresh(client, id);
      toast.success(l("saved"));
      close();
    },
  });
  const problem = groups.isError ? groups : grants.isError ? grants : null;
  const loading = groups.isFetching || grants.isFetching;
  return (
    <Dialog
      open
      onOpenChange={() => {
        if (!save.isPending) close();
      }}
    >
      <DialogContent>
        <DialogTitle>{l("grants")}</DialogTitle>
        <DialogDescription className="wrap-anywhere">
          {source.name} · {l("groups")}
        </DialogDescription>
        {problem ? (
          <Failure error={problem.error} retry={() => void problem.refetch()} />
        ) : loading ? (
          <p role="status">{t("loading")}</p>
        ) : groups.data?.length ? (
          <div className="divide-y">
            {groups.data.map((g) => (
              <label
                key={g.id}
                className="flex items-center justify-between gap-3 py-2 wrap-anywhere text-sm"
              >
                {g.name}
                <select
                  className={selectClass}
                  disabled={save.isPending}
                  value={level(g.id)}
                  onChange={(e) =>
                    setEdits({
                      ...edits,
                      [g.id]: e.target.value as AccessLevel,
                    })
                  }
                >
                  {Object.values(AccessLevel).map((k) => (
                    <option key={k} value={k}>
                      {l(k)}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        ) : (
          <p>{l("noGroups")}</p>
        )}
        {save.isError && <Failure error={save.error} />}
        <DialogFooter>
          <Button variant="outline" disabled={save.isPending} onClick={close}>
            {l("cancel")}
          </Button>
          <Button
            disabled={!!problem || loading || !Object.keys(edits).length}
            loading={save.isPending}
            onClick={() => save.mutate()}
          >
            {l("save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
export function DeleteSource({
  source,
  close,
  deleted,
}: Props & { deleted: () => void }) {
  const { l } = useLabels();
  const client = useQueryClient();
  const remove = useMutation({
    mutationFn: () => deleteDataSource(source.id),
    onSuccess: () => {
      deleted();
      void client.invalidateQueries({ queryKey: ["data-sources"] });
      for (const key of ["source", "sync", "connection", "source-job"])
        client.removeQueries({ queryKey: [key, source.id] });
      for (const key of ["questions", "dashboards", "navigation"])
        void client.invalidateQueries({ queryKey: [key] });
      toast.success(l("deleted"));
    },
  });
  return (
    <Dialog
      open
      onOpenChange={() => {
        if (!remove.isPending) close();
      }}
    >
      <DialogContent>
        <Trash2 className="size-10 rounded-full bg-danger-bg p-2 text-danger" />
        <DialogTitle className="wrap-anywhere">
          {l("remove")} «{source.name}»?
        </DialogTitle>
        <DialogDescription>{l("consequences")}</DialogDescription>
        {remove.isError &&
          (errorKey(remove.error) === "conflict" ? (
            <Alert tone="danger">{l("deleteConflict")}</Alert>
          ) : (
            <Failure error={remove.error} />
          ))}
        <DialogFooter>
          <Button variant="outline" onClick={close} disabled={remove.isPending}>
            {l("cancel")}
          </Button>
          <Button
            variant="destructive"
            loading={remove.isPending}
            onClick={() => remove.mutate()}
          >
            {l("remove")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
