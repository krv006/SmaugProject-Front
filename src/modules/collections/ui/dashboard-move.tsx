import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { canEdit } from "@/core/auth";
import { CollectionSelector } from "@/core/collection";
import { Problem } from "@/core/query";
import {
  updateDashboard,
  type DashboardItem,
  type CollectionOut,
  type UserOut,
} from "@/shared/api";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/shared/ui/dialog";
import { refreshCollections } from "../api/collections";
import { useCollectionLabels } from "../model/labels";

export function DashboardMove({
  item,
  collection,
  items,
  user,
  close,
}: {
  item: DashboardItem;
  collection: CollectionOut;
  items: CollectionOut[];
  user: UserOut;
  close: () => void;
}) {
  const { l, t } = useCollectionLabels();
  const client = useQueryClient();
  const [destination, setDestination] = useState("");
  const lock = useRef(false);
  const options = items.filter(
    (option) => option.id !== collection.id && canEdit(user, option),
  );
  const valid =
    canEdit(user, collection) &&
    options.some((option) => option.id === destination);
  const save = useMutation({
    retry: false,
    mutationFn: () => updateDashboard(item.id, { collection_id: destination }),
    onSuccess: () => {
      refreshCollections(client);
      close();
    },
    onSettled: () => {
      lock.current = false;
    },
  });
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !lock.current) close();
      }}
    >
      <DialogContent>
        <DialogTitle>{l("moveContent")}</DialogTitle>
        <DialogDescription>{item.name}</DialogDescription>
        <fieldset disabled={save.isPending}>
          <CollectionSelector
            items={items}
            destinations={options}
            value={destination}
            change={setDestination}
            searchLabel={l("destination")}
          />
        </fieldset>
        {save.isError && <Problem error={save.error} />}
        <div className="flex justify-end gap-2">
          <Button variant="outline" disabled={save.isPending} onClick={close}>
            {l("cancel")}
          </Button>
          <Button
            disabled={!valid || save.isPending}
            onClick={() => {
              if (!valid || lock.current) return;
              lock.current = true;
              save.mutate();
            }}
          >
            {save.isPending ? t("loading") : l("moveContent")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
