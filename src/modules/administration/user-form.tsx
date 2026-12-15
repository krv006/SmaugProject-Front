import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import {
  create,
  edit,
  name,
  password,
  reset,
  updatePayload,
} from "./user-model";
import { Role, addUser, editUser, type UserOut } from "@/shared/api";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { ActionDialog, selectStyle, useAdminAction } from "./common";

type Fields = z.infer<typeof create>;

export function UserForm({
  user,
  resetPassword,
  lastAdmin,
  self,
  close,
  sessionChanged,
}: {
  user?: UserOut;
  resetPassword?: boolean;
  lastAdmin?: boolean;
  self?: boolean;
  close: () => void;
  sessionChanged: () => Promise<void>;
}) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  const [confirmedRole, setConfirmedRole] = useState<Role>();
  const form = useForm<Fields>({
    resolver: zodResolver(
      create.extend({
        full_name: resetPassword ? z.string() : name,
        email: user ? z.string() : z.email(),
        password: user && !resetPassword ? z.string() : password,
      }),
    ),
    defaultValues: {
      full_name: user?.full_name ?? "",
      role: user?.role ?? "viewer",
      email: "",
      password: "",
    },
  });
  const action = useAdminAction(() => {
    form.reset();
    close();
  });
  const selectedRole = useWatch({ control: form.control, name: "role" });
  const roleChanged = !!user && selectedRole !== user.role;
  const confirmed =
    !(resetPassword || roleChanged) || confirmedRole === selectedRole;
  const title = t(
    resetPassword ? "adm.reset" : user ? "adm.edit" : "adm.createUser",
  );

  return (
    <ActionDialog
      title={title}
      description={user && user.full_name + " · " + user.email}
      close={close}
      busy={action.busy}
    >
      <form
        noValidate
        className="space-y-4"
        onSubmit={form.handleSubmit(
          (fields) =>
            confirmed &&
            action.run(async () => {
              if (!user) return addUser(create.parse(fields));
              if (resetPassword) await editUser(user.id, reset.parse(fields));
              else {
                const values = edit.parse(fields);
                await editUser(user.id, updatePayload(user, values));
              }
              if (self && (resetPassword || roleChanged))
                await sessionChanged();
            }),
        )}
      >
        <fieldset disabled={action.busy} className="grid gap-3">
          {!resetPassword && (
            <>
              <label>
                {t("adm.fullName")}
                <Input autoComplete="name" {...form.register("full_name")} />
              </label>
              {form.formState.errors.full_name && (
                <p role="alert">{t("adm.nameRule")}</p>
              )}
              {!user && (
                <label>
                  {t("auth.email")}
                  <Input
                    type="email"
                    autoComplete="off"
                    {...form.register("email")}
                  />
                </label>
              )}
              {form.formState.errors.email && (
                <p role="alert">{t("auth.badEmail")}</p>
              )}
              <label className="grid gap-1">
                {t("adm.role")}
                <select
                  className={selectStyle}
                  aria-disabled={lastAdmin}
                  {...form.register("role")}
                  onChange={(event) => {
                    if (!lastAdmin)
                      form.setValue(
                        "role",
                        z.enum(Role).parse(event.target.value),
                        { shouldDirty: true },
                      );
                    else event.currentTarget.value = user?.role ?? "admin";
                  }}
                >
                  {Object.values(Role).map((role) => (
                    <option
                      key={role}
                      value={role}
                      disabled={lastAdmin && role !== "admin"}
                    >
                      {t(role)}
                    </option>
                  ))}
                </select>
              </label>
              <p className="text-sm text-muted-foreground">
                {t(lastAdmin ? "adm.lastAdmin" : "adm.roleHint")}
              </p>
            </>
          )}
          {(!user || resetPassword) && (
            <>
              <label>
                {t("auth.password")}
                <Input
                  type={visible ? "text" : "password"}
                  autoComplete="new-password"
                  {...form.register("password")}
                />
              </label>
              <Button
                type="button"
                variant="outline"
                aria-pressed={visible}
                onClick={() => setVisible(!visible)}
              >
                {t("adm.showPassword")}
              </Button>
              <p
                className="text-sm"
                role={form.formState.errors.password ? "alert" : undefined}
              >
                {t("adm.passwordRule")}
              </p>
            </>
          )}
          {(resetPassword || roleChanged) && (
            <label className="flex items-center gap-2">
              <input
                key={String(resetPassword) + String(roleChanged)}
                type="checkbox"
                checked={confirmedRole === selectedRole}
                onChange={(event) =>
                  setConfirmedRole(
                    event.target.checked ? selectedRole : undefined,
                  )
                }
              />
              {t("adm.sessionWarning")}
            </label>
          )}
        </fieldset>
        {action.error && <p role="alert">{action.error}</p>}
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={close}
            disabled={action.busy}
          >
            {t("cancel")}
          </Button>
          <Button
            type="submit"
            disabled={
              action.busy || !confirmed || (!!user && !form.formState.isDirty)
            }
          >
            {t("adm.save")}
          </Button>
        </div>
      </form>
    </ActionDialog>
  );
}
