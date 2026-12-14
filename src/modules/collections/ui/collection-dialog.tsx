import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  CollectionSelector,
  collectionPath,
  hierarchy,
} from "@/core/collection";
import { Problem, useDraftNavigation, DiscardDraft } from "@/core/query";
import {
  createCollection,
  updateCollection,
  deleteCollection,
  HttpError,
  type CollectionOut,
  type UserOut,
} from "@/shared/api";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/shared/ui/dialog";
import { refreshCollections } from "../api/collections";
import { destinations } from "../lib/access";
import { useCollectionLabels } from "../model/labels";

export type CollectionAction = "create" | "edit" | "move" | "delete";
const schema = z.object({ name: z.string().trim().min(1).max(200) });

export function CollectionDialog({
  action,
  item,
  items,
  user,
  parent,
  close,
  done,
}: {
  action: CollectionAction;
  item?: CollectionOut;
  items: CollectionOut[];
  user: UserOut;
  parent?: string;
  close: () => void;
  done: (id?: string) => void;
}) {
  const { t, l } = useCollectionLabels();
  const client = useQueryClient();
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: item?.name ?? "" },
  });
  const initial = parent ?? item?.parent_id ?? "";
  const [destination, setDestination] = useState(initial);
  const cancel = useRef<HTMLButtonElement>(null);
  const lock = useRef(false);
  const { leaving: leavingRef, blocker } = useDraftNavigation(
    isDirty || destination !== initial,
    false,
  );
  const picking = action === "create" || action === "move";
  const options = destinations(
    user,
    items,
    action === "move" ? item : undefined,
  );
  const root =
    user.role === "admin" && !(action === "move" && item?.is_personal);
  const valid = destination
    ? options.some((option) => option.id === destination)
    : root;
  const mutation = useMutation({
    retry: false,
    mutationFn: async (name: string) => {
      if (action === "create")
        return createCollection({ name, parent_id: destination || null });
      if (!item) throw new Error(l("unavailable"));
      if (action === "delete") {
        await deleteCollection(item.id);
        return;
      }
      return updateCollection(
        item.id,
        action === "edit" ? { name } : { parent_id: destination || null },
      );
    },
    onSuccess: (saved) => {
      leavingRef.current = true;
      refreshCollections(client);
      done(saved?.id);
    },
    onSettled: () => {
      lock.current = false;
    },
  });
  function submit(name: string) {
    if (lock.current || (picking && !valid)) return;
    lock.current = true;
    mutation.mutate(name);
  }
  function dismiss() {
    if (lock.current) return;
    if ((isDirty || destination !== initial) && !window.confirm(l("discard")))
      return;
    close();
  }
  const title = action === "create" ? t("newCollection") : l(action);
  return (
    <>
      <Dialog
        open
        onOpenChange={(open) => {
          if (!open) dismiss();
        }}
      >
        <DialogContent
          onOpenAutoFocus={(event) => {
            if (action === "delete") {
              event.preventDefault();
              cancel.current?.focus();
            }
          }}
        >
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="wrap-anywhere">
            {item?.name ?? t("collection")}
            {action === "delete" && (
              <>
                <br />
                {l("confirmDelete")}
              </>
            )}
            {action === "move" && (
              <>
                <br />
                {collectionPath(
                  hierarchy(items),
                  item?.parent_id ?? null,
                  t("personal"),
                ) || l("root")}
              </>
            )}
          </DialogDescription>
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              if (action === "create" || action === "edit")
                void handleSubmit((value) => submit(value.name))(event);
              else {
                event.preventDefault();
                submit("");
              }
            }}
          >
            <fieldset
              className="grid min-w-0 gap-3"
              disabled={mutation.isPending}
            >
              {(action === "create" || action === "edit") && (
                <label className="grid gap-1">
                  {l("name")}
                  <Input
                    {...register("name")}
                    maxLength={200}
                    aria-invalid={!!errors.name}
                  />
                  {errors.name && <span role="alert">{l("invalid")}</span>}
                </label>
              )}
              {picking && (
                <CollectionSelector
                  items={items}
                  destinations={options}
                  value={destination}
                  change={setDestination}
                  searchLabel={l("destination")}
                  emptyLabel={root ? l("root") : undefined}
                />
              )}
            </fieldset>
            {mutation.isError && (
              <Problem
                error={mutation.error}
                message={
                  action === "delete" &&
                  mutation.error instanceof HttpError &&
                  mutation.error.status === 409
                    ? l("conflict")
                    : undefined
                }
              />
            )}
            <div className="flex justify-end gap-2">
              <Button
                ref={cancel}
                type="button"
                variant="outline"
                onClick={dismiss}
                disabled={mutation.isPending}
              >
                {l("cancel")}
              </Button>
              <Button
                disabled={
                  mutation.isPending ||
                  (picking && !valid) ||
                  (action === "move" && initial === destination)
                }
                variant={action === "delete" ? "destructive" : "default"}
              >
                {mutation.isPending
                  ? t("loading")
                  : action === "delete" || action === "move"
                    ? title
                    : l("save")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
      <DiscardDraft blocker={blocker} />
    </>
  );
}
