import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { MoreHorizontal } from "lucide-react";
import { canEdit } from "@/core/auth";
import { CollectionSelector } from "@/core/collection";
import {
  dashboardDetail,
  invalidateDashboards,
  Panel,
  reconcile,
} from "@/core/dashboard";
import { DiscardDraft, Problem, useDraftNavigation } from "@/core/query";
import {
  createDashboard,
  deleteDashboard,
  updateDashboard,
  type DashboardSummary,
  type CollectionOut,
  type UserOut,
} from "@/shared/api";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { useViewerLabels } from "./labels";
import { duplicatePayload } from "./model";

type Action = "metadata" | "duplicate" | "removeDashboard";

export function DashboardActions({
  dashboard,
  user,
  items,
  edit,
  viewing = false,
}: {
  dashboard: DashboardSummary;
  user: UserOut;
  items: CollectionOut[];
  edit?: string;
  viewing?: boolean;
}) {
  const { l, v } = useViewerLabels();
  const [action, setAction] = useState<Action>();
  if (!canEdit(user, dashboard)) return null;
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            aria-label={v("actions")}
            title={v("actions")}
            size="icon"
            variant="outline"
          >
            <MoreHorizontal size={18} />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {edit && (
            <DropdownMenuItem asChild>
              <Link to={edit}>{l("edit")}</Link>
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={() => setAction("metadata")}>
            {v("metadata")}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setAction("duplicate")}>
            {v("duplicate")}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setAction("removeDashboard")}>
            {v("removeDashboard")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {action && (
        <Management
          key={action}
          action={action}
          dashboard={dashboard}
          user={user}
          items={items}
          viewing={viewing}
          close={() => setAction(undefined)}
        />
      )}
    </>
  );
}

function Management({
  action,
  dashboard,
  user,
  items,
  viewing,
  close,
}: {
  action: Action;
  dashboard: DashboardSummary;
  user: UserOut;
  items: CollectionOut[];
  viewing: boolean;
  close: () => void;
}) {
  const { l, t, v } = useViewerLabels();
  const navigate = useNavigate();
  const client = useQueryClient();
  const lock = useRef(false);
  const cancel = useRef<HTMLButtonElement>(null);
  const [name, setName] = useState(
    action === "duplicate" ? "" : dashboard.name,
  );
  const [description, setDescription] = useState(dashboard.description ?? "");
  const [collection, setCollection] = useState(dashboard.collection_id);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const dirty =
    (action === "duplicate" && !!name.trim()) ||
    (action === "metadata" &&
      (name !== dashboard.name ||
        description !== (dashboard.description ?? "") ||
        collection !== dashboard.collection_id));
  const writable = items.filter((item) => canEdit(user, item));
  const valid =
    action === "removeDashboard" ||
    (!!name.trim() &&
      (writable.some((item) => item.id === collection) ||
        (action === "metadata" && dashboard.collection_id === collection)));
  const mutation = useMutation({
    retry: false,
    mutationFn: async () => {
      if (action === "removeDashboard") {
        await deleteDashboard(dashboard.id);
        return null;
      }
      if (action === "duplicate") {
        const source = await client.fetchQuery({
          ...dashboardDetail(user.id, dashboard.id),
          staleTime: 0,
        });
        return createDashboard(duplicatePayload(source, name, collection));
      }
      return updateDashboard(dashboard.id, {
        name: name.trim(),
        description: description.trim() || null,
        collection_id: collection,
      });
    },
    onSuccess: (result) => {
      navigation.leaving.current = true;
      if (result) {
        reconcile(client, user.id, result);
      } else {
        const key = { queryKey: ["dashboard-card", user.id, dashboard.id] };
        void client.cancelQueries(key);
        client.removeQueries(key);
        invalidateDashboards(client);
        if (viewing) void navigate("/dashboards", { replace: true });
        client.removeQueries({
          queryKey: dashboardDetail(user.id, dashboard.id).queryKey,
        });
      }
      close();
      if (result && action === "duplicate")
        void navigate("/dashboards/" + result.id);
    },
    onSettled: () => {
      lock.current = false;
    },
  });
  const navigation = useDraftNavigation(dirty, mutation.isPending);
  const dismiss = () => (dirty ? setConfirmDiscard(true) : close());
  return (
    <>
      <DiscardDraft blocker={navigation.blocker} />
      {confirmDiscard ? (
        <Panel title={v("discard")} close={() => setConfirmDiscard(false)}>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmDiscard(false)}>
              {v("keepEditing")}
            </Button>
            <Button variant="destructive" onClick={close}>
              {v("discardChanges")}
            </Button>
          </div>
        </Panel>
      ) : (
        <Panel
          title={v(action)}
          close={dismiss}
          busy={mutation.isPending}
          focus={
            action === "removeDashboard" ? () => cancel.current : undefined
          }
        >
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              if (!valid || lock.current) return;
              lock.current = true;
              mutation.mutate();
            }}
          >
            {action === "removeDashboard" ? (
              <div className="space-y-2">
                <p className="wrap-anywhere font-semibold">{dashboard.name}</p>
                <p>{v("deleteDescription")}</p>
              </div>
            ) : (
              <fieldset className="grid gap-3" disabled={mutation.isPending}>
                <label className="grid gap-1">
                  {l("name")}
                  <Input
                    value={name}
                    maxLength={200}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </label>
                {action === "metadata" && (
                  <label className="grid gap-1">
                    {l("description")}
                    <textarea
                      className="rounded-md border bg-surface p-2"
                      value={description}
                      maxLength={2000}
                      onChange={(e) => setDescription(e.target.value)}
                    />
                  </label>
                )}
                <CollectionSelector
                  items={items}
                  destinations={writable}
                  value={collection}
                  change={setCollection}
                />
              </fieldset>
            )}
            {mutation.error && <Problem error={mutation.error} />}
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                ref={cancel}
                variant="outline"
                onClick={dismiss}
                disabled={mutation.isPending}
              >
                {l("cancel")}
              </Button>
              <Button
                type="submit"
                variant={
                  action === "removeDashboard" ? "destructive" : "default"
                }
                disabled={!valid || mutation.isPending}
              >
                {mutation.isPending
                  ? t("loading")
                  : action === "removeDashboard"
                    ? v("deleteAction")
                    : action === "duplicate"
                      ? v(action)
                      : l("apply")}
              </Button>
            </div>
          </form>
        </Panel>
      )}
    </>
  );
}
