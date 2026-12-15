import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/core/auth";
import {
  deactivateUser,
  editUser,
  listUsers,
  listGroups,
  readGroup,
  readUser,
  Role,
} from "@/shared/api";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Badge } from "@/shared/ui/badge";
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/shared/ui/table";
import {
  ConfirmAction,
  Result,
  selectStyle,
  useAdminQuery,
  uuid,
} from "./common";
import { UserForm } from "./user-form";

const useUsers = () =>
  useAdminQuery(["users"], (signal) =>
    listUsers({ include_inactive: true }, { signal }),
  );

export function Users() {
  const { t, i18n } = useTranslation();
  const users = useUsers();
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [create, setCreate] = useState(false);
  const term = search.trim().toLocaleLowerCase(i18n.language);
  const rows = users.data?.filter(
    (user) =>
      (!role || role === user.role) &&
      (!status || (status === "active") === user.is_active) &&
      [user.full_name, user.email].some((value) =>
        value.toLocaleLowerCase(i18n.language).includes(term),
      ),
  );
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{t("users")}</h1>
        <Button onClick={() => setCreate(true)}>{t("adm.createUser")}</Button>
      </div>
      <div className="flex flex-wrap gap-2">
        <Input
          className="w-72"
          value={search}
          placeholder={t("search")}
          aria-label={t("search")}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className={selectStyle}
          aria-label={t("adm.role")}
          value={role}
          onChange={(e) => setRole(e.target.value)}
        >
          <option value="">{t("adm.allRoles")}</option>
          {Object.values(Role).map((value) => (
            <option key={value} value={value}>
              {t(value)}
            </option>
          ))}
        </select>
        <select
          className={selectStyle}
          aria-label={t("adm.status")}
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">{t("adm.allStatuses")}</option>
          <option value="active">{t("adm.active")}</option>
          <option value="inactive">{t("adm.inactive")}</option>
        </select>
      </div>
      <Result
        pending={users.isPending}
        error={users.error}
        available={!!rows}
        retry={users.refetch}
      >
        {users.isFetching && <p role="status">{t("loading")}</p>}
        {rows?.length ? (
          <Table>
            <TableHeader>
              <TableRow>
                {[
                  "adm.fullName",
                  "auth.email",
                  "adm.role",
                  "adm.status",
                  "adm.created",
                ].map((key) => (
                  <TableHead key={key}>{t(key)}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="max-w-64 whitespace-normal break-words">
                    <Link
                      className="font-medium text-primary underline-offset-4 hover:underline"
                      to={user.id}
                    >
                      {user.full_name}
                    </Link>
                  </TableCell>
                  <TableCell className="max-w-64 whitespace-normal break-all">
                    {user.email}
                  </TableCell>
                  <TableCell>{t(user.role)}</TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {t(user.is_active ? "adm.active" : "adm.inactive")}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {new Intl.DateTimeFormat(i18n.language).format(
                      new Date(user.created_at),
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <p>{t(users.data?.length ? "adm.noMatch" : "adm.emptyUsers")}</p>
        )}
      </Result>
      {create && (
        <UserForm
          close={() => setCreate(false)}
          sessionChanged={async () => {}}
        />
      )}
    </section>
  );
}

function Memberships({ id }: { id: string }) {
  const { t } = useTranslation();
  const [opened, setOpened] = useState(false);
  const memberships = useAdminQuery(
    ["users", id, "memberships"],
    async (signal) => {
      const groups = await listGroups({ signal });
      const matches = [];
      for (const group of groups) {
        const detail = await readGroup(group.id, { signal });
        if (detail.members.some((member) => member.id === id))
          matches.push(group);
      }
      return matches;
    },
    opened,
  );
  return (
    <section className="space-y-2">
      <Button
        variant="outline"
        aria-expanded={opened}
        onClick={() => setOpened(!opened)}
      >
        {t("groups")}
      </Button>
      {opened && (
        <Result
          pending={memberships.isPending}
          available={!!memberships.data}
          error={memberships.error}
          retry={memberships.refetch}
        >
          {memberships.data?.length ? (
            <ul className="space-y-2">
              {memberships.data.map((group) => (
                <li key={group.id}>
                  <Link
                    className="text-primary underline"
                    to={"/admin/groups/" + group.id}
                  >
                    {group.name}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p>{t("adm.noMatch")}</p>
          )}
        </Result>
      )}
    </section>
  );
}

export function UserDetail() {
  const { id = "" } = useParams();
  const { t } = useTranslation();
  const { session, logout } = useAuth();
  const users = useUsers();
  const query = useAdminQuery(
    ["users", id],
    (signal) => readUser(id, { signal }),
    uuid.test(id),
  );
  const [action, setAction] = useState<"edit" | "reset" | "status" | null>(
    null,
  );
  const close = () => setAction(null);
  if (!uuid.test(id)) return <p role="alert">{t("adm.missing")}</p>;
  const user = query.data;
  const self = session.status === "authenticated" && session.user.id === id;
  const lastAdmin =
    user?.role === "admin" &&
    user.is_active &&
    users.data?.filter((item) => item.is_active && item.role === "admin")
      .length === 1;
  const status = t(user?.is_active ? "adm.deactivate" : "adm.reactivate");
  return (
    <Result
      pending={query.isPending}
      error={query.error}
      available={!!user}
      retry={query.refetch}
    >
      {user && (
        <section className="space-y-4">
          <h1 className="break-words text-2xl font-semibold">
            {user.full_name}
          </h1>
          <p className="break-all">{user.email}</p>
          <p>
            {t(user.role)} · {t(user.is_active ? "adm.active" : "adm.inactive")}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setAction("edit")}>{t("adm.edit")}</Button>
            <Button variant="outline" onClick={() => setAction("reset")}>
              {t("adm.reset")}
            </Button>
            <Button
              variant="outline"
              disabled={user.is_active && (self || lastAdmin)}
              onClick={() => setAction("status")}
            >
              {status}
            </Button>
          </div>
          {user.is_active && (self || lastAdmin) && (
            <p>{t(lastAdmin ? "adm.lastAdmin" : "adm.selfDeactivate")}</p>
          )}
          <Memberships id={id} />
          {(action === "edit" || action === "reset") && (
            <UserForm
              user={user}
              lastAdmin={lastAdmin}
              self={self}
              resetPassword={action === "reset"}
              close={close}
              sessionChanged={logout}
            />
          )}
          {action === "status" && (
            <ConfirmAction
              title={status}
              description={t(
                user.is_active
                  ? "adm.deactivationHint"
                  : "adm.reactivationHint",
              )}
              close={close}
              task={() =>
                user.is_active
                  ? deactivateUser(id)
                  : editUser(id, { is_active: true })
              }
            />
          )}
        </section>
      )}
    </Result>
  );
}
