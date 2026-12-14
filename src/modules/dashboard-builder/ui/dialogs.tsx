import { useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { canEdit } from "@/core/auth";
import {
  CollectionSelector,
  collectionPath,
  hierarchy,
} from "@/core/collection";
import { intervals, Markdown, type Draft } from "@/core/dashboard";
import { Problem } from "@/core/query";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/shared/ui/dialog";
import type { CollectionOut, QuestionOut, UserOut } from "@/shared/api";
import { dashboardQuestions } from "../api/dashboard";
import { useDashboardLabels } from "../model/labels";

export function Panel({
  title,
  close,
  children,
  busy = false,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  busy?: boolean;
}) {
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) close();
      }}
    >
      <DialogContent className="max-h-[85vh] overflow-auto">
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription className="sr-only">{title}</DialogDescription>
        {children}
      </DialogContent>
    </Dialog>
  );
}

const metadataSchema = z.object({
  name: z.string().trim().min(1).max(200),
  description: z.string().max(2000),
});
export type DashboardMetadata = Pick<
  Draft,
  "name" | "description" | "collection_id" | "refresh_interval"
>;
export function MetadataForm({
  initial,
  items,
  user,
  create,
  submit,
  pending = false,
  error,
  close,
}: {
  initial: DashboardMetadata;
  items: CollectionOut[];
  user: UserOut;
  create?: boolean;
  submit: (metadata: DashboardMetadata) => void;
  pending?: boolean;
  error?: Error | null;
  close: () => void;
}) {
  const { l, t } = useDashboardLabels();
  const [collection, setCollection] = useState(initial.collection_id);
  const [interval, setInterval] = useState(initial.refresh_interval);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: { name: initial.name, description: initial.description },
    resolver: zodResolver(metadataSchema),
  });
  const writable = items.filter((item) => canEdit(user, item));
  const valid = collection
    ? (collection === initial.collection_id && !create) ||
      writable.some((item) => item.id === collection)
    : !!create;
  return (
    <Panel
      title={create ? t("newDashboard") : l("settings")}
      close={close}
      busy={pending}
    >
      <form
        className="grid gap-4"
        onSubmit={handleSubmit((values) => {
          if (valid && !pending)
            submit({
              ...values,
              collection_id: collection,
              refresh_interval: interval,
            });
        })}
      >
        <fieldset disabled={pending} className="grid gap-3">
          <label className="grid gap-1">
            {l("name")}
            <Input
              {...register("name")}
              aria-invalid={!!errors.name}
              maxLength={200}
            />
          </label>
          <label className="grid gap-1">
            {l("description")}
            <textarea
              className="rounded-md border bg-surface p-2"
              {...register("description")}
              maxLength={2000}
            />
          </label>
          <label>{t("collection")}</label>
          <CollectionSelector
            items={items}
            destinations={writable}
            value={collection}
            change={setCollection}
            emptyLabel={create ? l("personal") : undefined}
          />
          <label className="grid gap-1">
            {l("interval")}
            <select
              className="h-9 rounded-md border bg-surface px-2"
              value={interval}
              onChange={(event) =>
                setInterval(
                  intervals.find((i) => i === Number(event.target.value)) ?? 0,
                )
              }
            >
              {intervals.map((value) => (
                <option key={value} value={value}>
                  {value === 0 ? l("off") : value + " " + l("minutes")}
                </option>
              ))}
            </select>
          </label>
        </fieldset>
        {(errors.name || errors.description) && (
          <p role="alert">{l("invalid")}</p>
        )}
        {error && <Problem error={error} />}
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={close}
            disabled={pending}
          >
            {l("cancel")}
          </Button>
          <Button disabled={!valid || pending}>
            {pending ? t("loading") : create ? t("create") : l("apply")}
          </Button>
        </div>
      </form>
    </Panel>
  );
}

export function QuestionPicker({
  user,
  items,
  add,
  close,
  recovery,
}: {
  user: UserOut;
  items: CollectionOut[];
  add: (q: QuestionOut) => void;
  close: () => void;
  recovery?: string;
}) {
  const { t, l, locale } = useDashboardLabels();
  const [search, setSearch] = useState("");
  const [collection, setCollection] = useState("");
  const questions = useQuery(dashboardQuestions(user.id));
  const tree = useMemo(() => hierarchy(items), [items]);
  const rows = (questions.isSuccess ? questions.data : []).filter(
    (q) =>
      (!collection || q.collection_id === collection) &&
      q.name
        .toLocaleLowerCase(locale)
        .includes(search.trim().toLocaleLowerCase(locale)),
  );
  return (
    <Panel title={l("savedQuestion")} close={close}>
      <Input
        type="search"
        aria-label={l("search")}
        placeholder={l("search")}
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      <CollectionSelector
        items={items}
        destinations={items}
        value={collection}
        change={setCollection}
        emptyLabel={t("collections")}
      />
      {questions.isPending ? (
        <p role="status">{t("loading")}</p>
      ) : questions.isError ? (
        <Problem
          error={questions.error}
          retry={() => void questions.refetch()}
        />
      ) : !rows.length ? (
        <div className="grid gap-2">
          <p>{l("nothing")}</p>
          {!questions.data.length && recovery && (
            <Link className="text-primary underline" to={recovery}>
              {t("visual")}
            </Link>
          )}
        </div>
      ) : (
        <ul className="max-h-80 divide-y overflow-auto rounded-md border">
          {rows.map((q) => (
            <li key={q.id}>
              <button
                type="button"
                onClick={() => add(q)}
                className="grid w-full min-w-0 gap-1 p-3 text-left hover:bg-muted"
              >
                <span className="wrap-anywhere font-medium">{q.name}</span>
                <span className="wrap-anywhere text-xs text-muted-foreground">
                  {q.mode === "sql" ? "SQL" : t("visual")} · {q.viz_type}{" "}
                  {collectionPath(tree, q.collection_id, t("personal"))}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export function MarkdownDialog({
  initial,
  save,
  close,
}: {
  initial: string;
  save: (text: string) => void;
  close: () => void;
}) {
  const { l } = useDashboardLabels();
  const [text, setText] = useState(initial);
  return (
    <Panel title={l("markdown")} close={close}>
      <textarea
        aria-label={l("markdown")}
        className="min-h-40 rounded-md border bg-surface p-2 font-mono"
        maxLength={10000}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <div className="min-h-16 rounded-md border p-3">
        <Markdown text={text} />
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={close}>
          {l("cancel")}
        </Button>
        <Button onClick={() => save(text)}>{l("apply")}</Button>
      </div>
    </Panel>
  );
}
