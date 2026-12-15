import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  addGroup,
  addMember,
  editGroup,
  listGroups,
  listUsers,
  readGroup,
  removeGroup,
  removeMember,
  type GroupOut,
} from "@/shared/api";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/shared/ui/table";
import {
  ActionDialog,
  ConfirmAction,
  denied,
  Result,
  useAdminAction,
  useAdminQuery,
  uuid,
} from "./common";

const schema = z.object({ name: z.string().trim().min(1).max(200) });

function GroupForm({ group, close }: { group?: GroupOut; close: () => void }) {
  const { t } = useTranslation();
  const action = useAdminAction(close);
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: group?.name ?? "" },
  });
  return (
    <ActionDialog
      title={t(group ? "adm.edit" : "adm.createGroup")}
      close={close}
      busy={action.busy}
    >
      <form
        className="space-y-4"
        onSubmit={form.handleSubmit((data) =>
          action.run(() =>
            group ? editGroup(group.id, data) : addGroup(data),
          ),
        )}
      >
        <label>
          {t("adm.groupName")}
          <Input autoFocus disabled={action.busy} {...form.register("name")} />
        </label>
        {form.formState.errors.name && <p role="alert">{t("adm.nameRule")}</p>}
        {action.error && <p role="alert">{action.error}</p>}
        <Button type="submit" disabled={action.busy || !form.formState.isDirty}>
          {t("adm.save")}
        </Button>
      </form>
    </ActionDialog>
  );
}

export function Groups() {
  const { t, i18n } = useTranslation();
  const query = useAdminQuery(["groups"], (signal) => listGroups({ signal }));
  const [search, setSearch] = useState("");
  const [create, setCreate] = useState(false);
  const rows = query.data?.filter((group) =>
    group.name
      .toLocaleLowerCase(i18n.language)
      .includes(search.trim().toLocaleLowerCase(i18n.language)),
  );
  return (
    <section className="space-y-4">
      <div className="flex justify-between gap-3">
        <h1 className="text-2xl font-semibold">{t("groups")}</h1>
        <Button onClick={() => setCreate(true)}>{t("adm.createGroup")}</Button>
      </div>
      <Input
        className="w-72"
        aria-label={t("search")}
        placeholder={t("search")}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <Result
        pending={query.isPending}
        error={query.error}
        available={!!rows}
        retry={query.refetch}
      >
        {query.isFetching && <p role="status">{t("loading")}</p>}
        {rows?.length ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("adm.groupName")}</TableHead>
                <TableHead>{t("adm.created")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((group) => (
                <TableRow key={group.id}>
                  <TableCell className="max-w-96 whitespace-normal break-words">
                    <Link
                      className="text-primary hover:underline"
                      to={group.id}
                    >
                      {group.name}
                    </Link>
                  </TableCell>
                  <TableCell>
                    {new Intl.DateTimeFormat(i18n.language).format(
                      new Date(group.created_at),
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <p>{t(query.data?.length ? "adm.noMatch" : "adm.emptyGroups")}</p>
        )}
      </Result>
      {create && <GroupForm close={() => setCreate(false)} />}
    </section>
  );
}

function AddMembers({
  groupId,
  existing,
  close,
}: {
  groupId: string;
  existing: string[];
  close: () => void;
}) {
  const { t } = useTranslation();
  const users = useAdminQuery(["users"], (signal) =>
    listUsers({ include_inactive: true }, { signal }),
  );
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [failures, setFailures] = useState<string[]>([]);
  const action = useAdminAction(() => {});
  const available = users.data?.filter((user) => !existing.includes(user.id));
  const term = search.trim().toLocaleLowerCase();
  const matches = available?.filter((user) =>
    [user.full_name, user.email].some((value) =>
      value.toLocaleLowerCase().includes(term),
    ),
  );
  return (
    <ActionDialog title={t("adm.addMembers")} close={close} busy={action.busy}>
      <Result
        pending={users.isPending}
        error={users.error}
        available={!!available}
        retry={users.refetch}
      >
        <fieldset
          disabled={action.busy}
          className="max-h-72 space-y-2 overflow-auto"
        >
          <Input
            aria-label={t("search")}
            placeholder={t("search")}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          {matches?.map((user) => (
            <label key={user.id} className="flex items-center gap-2 break-all">
              <input
                type="checkbox"
                checked={selected.includes(user.id)}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setSelected((previous) =>
                    checked
                      ? [...previous, user.id]
                      : previous.filter((id) => id !== user.id),
                  );
                }}
              />
              {user.full_name} · {user.email} · {t(user.role)}
            </label>
          ))}
          {!matches?.length && <p>{t("adm.noMatch")}</p>}
        </fieldset>
        {failures.length > 0 && (
          <p role="alert">
            {t("adm.membersFailed")} {failures.join(", ")}
          </p>
        )}
        {action.error && <p role="alert">{action.error}</p>}
        <Button
          disabled={
            action.busy ||
            !selected.some((id) => available?.some((user) => user.id === id))
          }
          onClick={() =>
            void action.run(async () => {
              const failed: string[] = [];
              const eligible =
                available?.filter((user) => selected.includes(user.id)) ?? [];
              for (const user of eligible) {
                try {
                  await addMember(groupId, { user_id: user.id });
                } catch (error) {
                  if (denied(error)) throw error;
                  failed.push(user.id);
                }
              }
              setSelected(failed);
              setFailures(
                eligible
                  .filter((user) => failed.includes(user.id))
                  .map((user) => user.full_name),
              );
              if (!failed.length) close();
            })
          }
        >
          {t("adm.addMembers")}
        </Button>
      </Result>
    </ActionDialog>
  );
}

export function GroupDetail() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id = "" } = useParams();
  const query = useAdminQuery(
    ["groups", id],
    (signal) => readGroup(id, { signal }),
    uuid.test(id),
  );
  const [action, setAction] = useState<"edit" | "delete" | "add" | null>(null);
  const [member, setMember] = useState<string | null>(null);
  const close = () => setAction(null);
  if (!uuid.test(id)) return <p role="alert">{t("adm.missing")}</p>;
  const group = query.data;
  return (
    <Result
      pending={query.isPending}
      error={query.error}
      available={!!group}
      retry={query.refetch}
    >
      {group && (
        <section className="space-y-4">
          <h1 className="break-words text-2xl font-semibold">{group.name}</h1>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setAction("add")}>
              {t("adm.addMembers")}
            </Button>
            <Button variant="outline" onClick={() => setAction("edit")}>
              {t("adm.edit")}
            </Button>
            <Button variant="outline" onClick={() => setAction("delete")}>
              {t("adm.deleteGroup")}
            </Button>
          </div>
          <Link className="text-primary underline" to="/admin/permissions">
            {t("permissions")}
          </Link>
          <h2 className="font-semibold">{t("adm.members")}</h2>
          {group.members.length ? (
            <ul className="divide-y rounded-md border">
              {group.members.map((user) => (
                <li
                  className="flex items-center justify-between gap-4 p-3"
                  key={user.id}
                >
                  <Link
                    className="break-all text-primary hover:underline"
                    to={"/admin/users/" + user.id}
                  >
                    {user.full_name} · {user.email} · {t(user.role)}
                  </Link>
                  <Button variant="outline" onClick={() => setMember(user.id)}>
                    {t("adm.removeMember")}
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <p>{t("adm.noMembers")}</p>
          )}
          {action === "edit" && <GroupForm group={group} close={close} />}
          {action === "add" && (
            <AddMembers
              groupId={id}
              existing={group.members.map((user) => user.id)}
              close={close}
            />
          )}
          {action === "delete" && (
            <ConfirmAction
              title={t("adm.deleteGroup")}
              description={t("adm.deleteGroupHint")}
              close={close}
              task={() => removeGroup(id)}
              done={() => navigate("/admin/groups", { replace: true })}
            />
          )}
          {member && (
            <ConfirmAction
              title={t("adm.removeMember")}
              description={
                group.members.find((user) => user.id === member)?.full_name ??
                ""
              }
              close={() => setMember(null)}
              task={() => removeMember(id, member)}
            />
          )}
        </section>
      )}
    </Result>
  );
}
