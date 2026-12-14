import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Problem, useDraftNavigation, DiscardDraft } from "@/core/query";
import {
  HttpError,
  listGroups,
  readCollectionPermissions,
  replaceCollectionPermissions,
  type CollectionOut,
  type CollectionLevel,
  type CollectionPermissionOut,
} from "@/shared/api";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/shared/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import { permissionsPayload, refreshCollections } from "../api/collections";
import { useCollectionLabels } from "../model/labels";

type Level = CollectionLevel | "none";
export function Permissions({
  item,
  userId,
  close,
}: {
  item: CollectionOut;
  userId: string;
  close: () => void;
}) {
  const { t, l } = useCollectionLabels();
  const client = useQueryClient();
  const groups = useQuery({
    queryKey: ["groups", userId],
    queryFn: ({ signal }) => listGroups({ signal }),
  });
  const permissions = useQuery({
    queryKey: ["collection-permissions", userId, item.id],
    queryFn: ({ signal }) => readCollectionPermissions(item.id, { signal }),
    refetchOnWindowFocus: false,
  });
  const [draft, setDraft] = useState<Record<string, Level>>({});
  const [baseline, setBaseline] = useState<CollectionPermissionOut[]>();
  const lock = useRef(false);
  const dirty = Object.keys(draft).length > 0;
  const { blocker } = useDraftNavigation(dirty, false);
  const original = baseline ?? permissions.data ?? [];
  const current = Object.assign(
    Object.fromEntries(original.map((row) => [row.group_id, row.level])),
    draft,
  );
  const payload = permissionsPayload(current);
  const mutation = useMutation({
    retry: false,
    mutationFn: async () => {
      const latest = await readCollectionPermissions(item.id);
      const before = new Map(original.map((row) => [row.group_id, row.level]));
      if (
        latest.length !== before.size ||
        latest.some((row) => before.get(row.group_id) !== row.level)
      )
        throw new HttpError(l("stalePermissions"), 409, undefined, undefined);
      return replaceCollectionPermissions(item.id, payload);
    },
    onSuccess: () => {
      refreshCollections(client);
      close();
    },
    onSettled: () => {
      lock.current = false;
    },
  });
  function dismiss() {
    if (!lock.current && (!dirty || window.confirm(l("discard")))) close();
  }
  return (
    <>
      <Dialog
        open
        onOpenChange={(open) => {
          if (!open) dismiss();
        }}
      >
        <DialogContent className="max-w-2xl">
          <DialogTitle>
            {t("permissions")} · {item.name}
          </DialogTitle>
          <DialogDescription>{l("semantics")}</DialogDescription>
          {groups.isError && (
            <Problem error={groups.error} retry={() => void groups.refetch()} />
          )}
          {permissions.isError && (
            <Problem
              error={permissions.error}
              retry={() => void permissions.refetch()}
            />
          )}
          {(groups.isPending || permissions.isPending) && (
            <p role="status">{t("loading")}</p>
          )}
          {groups.isSuccess &&
            permissions.isSuccess &&
            (!groups.data.length ? (
              <p>{l("groupsEmpty")}</p>
            ) : (
              <div className="max-h-[48vh] overflow-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{l("group")}</TableHead>
                      <TableHead>{t("permissions")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {groups.data.map((group) => (
                      <TableRow key={group.id}>
                        <TableCell className="whitespace-normal">
                          {group.name}
                        </TableCell>
                        <TableCell>
                          <select
                            disabled={mutation.isPending}
                            aria-label={group.name}
                            className="min-h-9 rounded-md border bg-surface px-2"
                            value={current[group.id] ?? "none"}
                            onChange={(event) => {
                              if (!baseline) setBaseline(permissions.data);
                              const level = event.target.value as Level;
                              setDraft((previous) => ({
                                ...previous,
                                [group.id]: level,
                              }));
                            }}
                          >
                            <option value="none">{l("none")}</option>
                            <option value="view">{l("view")}</option>
                            <option value="edit">{l("write")}</option>
                          </select>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ))}
          {dirty && <p role="status">{l("unsaved")}</p>}
          {payload.permissions.length > 200 && (
            <p role="alert">{l("tooMany")}</p>
          )}
          {mutation.isError && (
            <Problem
              error={mutation.error}
              message={
                mutation.error instanceof HttpError &&
                mutation.error.status === 409
                  ? l("stalePermissions")
                  : undefined
              }
            />
          )}
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={dismiss}
              disabled={mutation.isPending}
            >
              {l("cancel")}
            </Button>
            <Button
              disabled={
                !dirty ||
                !groups.isSuccess ||
                !permissions.isSuccess ||
                mutation.isPending ||
                payload.permissions.length > 200
              }
              onClick={() => {
                if (lock.current) return;
                lock.current = true;
                mutation.mutate();
              }}
            >
              {mutation.isPending ? t("loading") : l("save")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <DiscardDraft blocker={blocker} />
    </>
  );
}
