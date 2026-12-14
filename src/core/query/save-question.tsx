import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { canEdit } from "@/core/auth";
import {
  createQuestion,
  updateQuestion,
  type CollectionOut,
  type QuestionOut,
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
import { useLabels } from "./labels";
import { Problem } from "./results";
import { queryBody, type AnalyticalQuery } from "./execution";

export function SaveQuestion({
  title,
  saved,
  query,
  user,
  collections,
  close,
  success,
}: {
  title: string;
  saved?: QuestionOut;
  query: AnalyticalQuery;
  user: UserOut;
  collections: CollectionOut[];
  close: () => void;
  success: (q: QuestionOut) => void;
}) {
  const { l, t } = useLabels();
  const client = useQueryClient();
  const editable = collections.filter((c) => canEdit(user, c));
  const [name, setName] = useState(title);
  const [description, setDescription] = useState(saved?.description ?? "");
  const [ttl, setTtl] = useState(saved?.cache_ttl?.toString() ?? "");
  const [collection, setCollection] = useState(
    saved
      ? (saved.collection_id ?? "")
      : (editable.find((c) => c.is_personal && !c.parent_id)?.id ?? ""),
  );
  const lock = useRef(false);
  const [invalid, setInvalid] = useState(false);
  const update =
    !!saved?.can_edit && saved.data_source_id === query.data_source_id;
  const mutation = useMutation({
    retry: false,
    mutationFn: (existing: boolean) => {
      const { data_source_id, ...body } = queryBody(query);
      const info = {
        ...body,
        name: name.trim(),
        description: description.trim() || null,
        collection_id: collection || null,
        cache_ttl: ttl === "" ? null : Number(ttl),
        viz_type: saved?.viz_type ?? ("table" as const),
        viz_settings: saved?.viz_settings ?? {},
      };
      return existing && update
        ? updateQuestion(saved.id, info)
        : createQuestion({ ...info, data_source_id });
    },
    onSuccess: (question) => {
      client.setQueryData(["question-editor", user.id, question.id], question);
      for (const key of [
        "questions",
        "collections",
        "collection",
        "search",
        "navigation",
        "home",
      ])
        void client.invalidateQueries({ queryKey: [key] });
      success(question);
    },
  });
  function submit(existing: boolean) {
    if (lock.current) return;
    const valid =
      name.trim().length > 0 &&
      name.trim().length <= 200 &&
      description.trim().length <= 2000 &&
      (!ttl || (/^\d+$/.test(ttl) && Number(ttl) <= 86400)) &&
      (!collection || editable.some((item) => item.id === collection));
    setInvalid(!valid);
    if (valid) {
      lock.current = true;
      mutation.mutate(existing, {
        onSettled: () => {
          lock.current = false;
        },
      });
    }
  }
  function collectionLabel(item: CollectionOut) {
    const names = [item.name];
    let node = item;
    while (node.parent_id && names.length < 10) {
      const parent = collections.find((c) => c.id === node.parent_id);
      if (!parent) break;
      names.unshift(parent.name);
      node = parent;
    }
    return names.join(" / ");
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !mutation.isPending) close();
      }}
    >
      <DialogContent>
        <DialogTitle>{l("save")}</DialogTitle>
        <DialogDescription>{l("destination")}</DialogDescription>
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            submit(update);
          }}
        >
          <label className="grid gap-1">
            {l("title")}
            <Input
              value={name}
              maxLength={200}
              required
              onChange={(event) => setName(event.target.value)}
            />
          </label>
          <label className="grid gap-1">
            {l("description")}
            <textarea
              className="rounded-md border bg-surface p-2"
              rows={3}
              maxLength={2000}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </label>
          <label className="grid gap-1">
            {l("destination")}
            <select
              className="h-8 rounded-md border bg-surface px-2"
              aria-label={l("destination")}
              value={collection}
              onChange={(event) => setCollection(event.target.value)}
            >
              <option value="">{l("unfiled")}</option>
              {editable.map((c) => (
                <option key={c.id} value={c.id}>
                  {collectionLabel(c)}
                </option>
              ))}
            </select>
          </label>
          {!editable.length && (
            <p className="text-muted-foreground">{l("noCollections")}</p>
          )}
          <label className="grid gap-1">
            {l("ttl")}
            <Input
              value={ttl}
              type="number"
              min={0}
              max={86400}
              onChange={(event) => setTtl(event.target.value)}
            />
            <small>{l("ttlHint")}</small>
          </label>
          {invalid && (
            <p role="alert" className="text-destructive">
              {l("invalid")}
            </p>
          )}
          {mutation.isError && <Problem error={mutation.error} />}
          <div className="flex flex-wrap gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={mutation.isPending}
              onClick={close}
            >
              {t("cancel")}
            </Button>
            {saved && (
              <Button
                type="button"
                variant="outline"
                disabled={mutation.isPending}
                onClick={() => submit(false)}
              >
                {l("saveNew")}
              </Button>
            )}
            {(!saved || update) && (
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending
                  ? t("loading")
                  : l(update ? "update" : "save")}
              </Button>
            )}
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
