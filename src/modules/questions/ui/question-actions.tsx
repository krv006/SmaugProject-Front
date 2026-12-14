import { CollectionSelector } from "@/core/collection";
import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { MoreHorizontal } from "lucide-react";
import { z } from "zod";
import { canEdit } from "@/core/auth";
import { Problem } from "@/core/query";
import {
  type CollectionOut,
  type DataSourceOut,
  type QuestionOut,
  type UserOut,
} from "@/shared/api";
import { Button } from "@/shared/ui/button";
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
import { Input } from "@/shared/ui/input";
import { manageQuestion, type ManagementAction } from "../api/manage";
import { refreshQuestionCaches } from "../api/queries";
import { accessLost, questionAccess } from "../lib/questions";
import { useQuestionLabels } from "../model/labels";

export type QuestionContext = {
  user: UserOut;
  collections: CollectionOut[];
  sources: DataSourceOut[];
  href: (id: string) => string;
  editHref: (id: string) => string;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
};

export function QuestionActions({
  item,
  context,
  open = false,
}: {
  item: QuestionOut;
  context: QuestionContext;
  open?: boolean;
}) {
  const { t, l } = useQuestionLabels();
  const [action, setAction] = useState<ManagementAction>();
  const access = questionAccess(context.user, item, context.sources);
  if (!open && !access.manage && !access.duplicate) return null;
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="icon" variant="ghost" aria-label={l("actions")}>
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {open && (
            <DropdownMenuItem asChild>
              <Link to={context.href(item.id)}>{l("open")}</Link>
            </DropdownMenuItem>
          )}
          {access.edit && (
            <DropdownMenuItem asChild>
              <Link to={context.editHref(item.id)}>{t("questionEdit")}</Link>
            </DropdownMenuItem>
          )}
          {access.manage && (
            <DropdownMenuItem onSelect={() => setAction("metadata")}>
              {l("metadata")}
            </DropdownMenuItem>
          )}
          {access.duplicate && (
            <DropdownMenuItem onSelect={() => setAction("duplicate")}>
              {l("duplicate")}
            </DropdownMenuItem>
          )}
          {access.manage && (
            <DropdownMenuItem onSelect={() => setAction("move")}>
              {l("move")}
            </DropdownMenuItem>
          )}
          {access.manage && (
            <DropdownMenuItem onSelect={() => setAction("delete")}>
              {l("delete")}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {action && (
        <QuestionManagementDialog
          key={action}
          action={action}
          item={item}
          context={context}
          close={() => setAction(undefined)}
        />
      )}
    </>
  );
}

const metadata = z.object({
  name: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000),
  ttl: z
    .string()
    .regex(/^\d*$/)
    .refine((value) => Number(value) <= 86400),
});

export function QuestionManagementDialog({
  action,
  item,
  context,
  close,
}: {
  action: ManagementAction;
  item: QuestionOut;
  context: QuestionContext;
  close: () => void;
}) {
  const { t, l } = useQuestionLabels();
  const client = useQueryClient();
  const [name, setName] = useState(action === "duplicate" ? "" : item.name);
  const [description, setDescription] = useState(item.description ?? "");
  const [ttl, setTtl] = useState(item.cache_ttl?.toString() ?? "");
  const [destination, setDestination] = useState(item.collection_id ?? "");
  const [invalid, setInvalid] = useState(false);
  const lock = useRef(false);
  const cancel = useRef<HTMLButtonElement>(null);
  const writable = context.collections.filter((collection) =>
    canEdit(context.user, collection),
  );
  const form = metadata.safeParse({ name, description, ttl });
  const mutation = useMutation({
    retry: false,
    mutationFn: () => {
      const access = questionAccess(context.user, item, context.sources);
      const info = form.success ? form.data : { name, description, ttl };
      return manageQuestion(
        action,
        item,
        { ...info, destination },
        access.duplicate ? access.source?.id : undefined,
      );
    },
    onSuccess: (saved) => {
      refreshQuestionCaches(client, context.user.id, saved ?? undefined);
      if (action === "move") {
        void client.invalidateQueries({
          queryKey: ["question-editor", context.user.id, item.id],
        });
      }
      if (action === "delete") {
        context.onDelete(item.id);
        client.removeQueries({
          queryKey: ["question-editor", context.user.id, item.id],
        });
        client.removeQueries({
          queryKey: ["question-results", context.user.id, item.id],
        });
      }
      if (action === "duplicate" && saved) context.onDuplicate(saved.id);
      close();
    },
    onError: (error) => {
      if (accessLost(error))
        void client.invalidateQueries({
          queryKey: ["question-editor", context.user.id, item.id],
        });
    },
    onSettled: () => {
      lock.current = false;
    },
  });
  const picking = action === "move" || action === "duplicate";
  const allowedDestination =
    !destination ||
    writable.some((collection) => collection.id === destination);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !lock.current) close();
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
        <DialogTitle>{l(action)}</DialogTitle>
        <DialogDescription className="wrap-anywhere">
          {item.name}
          {action === "delete" && (
            <>
              <br />
              {l("consequence")}
            </>
          )}
        </DialogDescription>
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (lock.current) return;
            if (
              ((action === "metadata" || action === "duplicate") &&
                !form.success) ||
              (picking && !allowedDestination)
            ) {
              setInvalid(true);
              return;
            }
            lock.current = true;
            mutation.mutate();
          }}
        >
          <fieldset disabled={mutation.isPending} className="grid gap-3">
            {(action === "metadata" || action === "duplicate") && (
              <label>
                {l("name")}
                <Input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={200}
                />
              </label>
            )}
            {action === "metadata" && (
              <>
                <label>
                  {l("description")}
                  <Input
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    maxLength={2000}
                  />
                </label>
                <label>
                  {l("ttl")}
                  <Input
                    inputMode="numeric"
                    value={ttl}
                    onChange={(event) => setTtl(event.target.value)}
                  />
                </label>
              </>
            )}
            {picking && (
              <CollectionSelector
                items={context.collections}
                destinations={writable}
                value={destination}
                change={setDestination}
                searchLabel={l("destination")}
                emptyLabel={l("uncategorized")}
              />
            )}
          </fieldset>
          {invalid && <p role="alert">{l("invalid")}</p>}
          {mutation.isError && <Problem error={mutation.error} />}
          <div className="flex justify-end gap-2">
            <Button
              ref={cancel}
              variant="outline"
              type="button"
              onClick={close}
              disabled={mutation.isPending}
            >
              {l("cancel")}
            </Button>
            <Button
              type="submit"
              variant={action === "delete" ? "destructive" : "default"}
              disabled={
                mutation.isPending ||
                (action === "move" &&
                  destination === (item.collection_id ?? ""))
              }
            >
              {mutation.isPending
                ? t("loading")
                : action === "delete" ||
                    action === "move" ||
                    action === "duplicate"
                  ? l(action)
                  : l("save")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
