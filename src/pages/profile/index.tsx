import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/core/auth";
import { Locale, type UserOut } from "@/shared/api";
import { setTheme, useTheme } from "@/shared/theme";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";

const schema = z.object({
  full_name: z.string().trim().min(1).max(200),
  locale: z.enum(Locale),
});
const localeNames = { uz: "O‘zbekcha", ru: "Русский", en: "English" };

function ProfileForm({ user }: { user: UserOut }) {
  const { t } = useTranslation();
  const { updateProfile } = useAuth();
  const { preference } = useTheme();
  const [status, setStatus] = useState<"saved" | "failed" | null>(null);
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: { full_name: user.full_name, locale: user.locale },
  });
  return (
    <section className="mx-auto max-w-3xl space-y-6 p-6">
      <h1 className="text-2xl font-semibold">{t("profile")}</h1>
      <p className="break-all">
        {user.email} · {t(user.role)}
      </p>
      <form
        className="space-y-4"
        onSubmit={form.handleSubmit(async (fields) => {
          setStatus(null);
          try {
            const result = await updateProfile(fields);
            form.reset({ full_name: result.full_name, locale: result.locale });
            setStatus("saved");
          } catch {
            setStatus("failed");
          }
        })}
      >
        <fieldset className="grid gap-3" disabled={form.formState.isSubmitting}>
          <label>
            {t("adm.fullName")}
            <Input {...form.register("full_name")} />
          </label>
          {form.formState.errors.full_name && (
            <p role="alert">{t("adm.nameRule")}</p>
          )}
          <label className="grid gap-1">
            {t("language")}
            <select
              className="min-h-9 rounded-md border bg-background px-3"
              {...form.register("locale")}
            >
              {Object.entries(localeNames).map(([id, name]) => (
                <option key={id} value={id} lang={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        </fieldset>
        <Button
          type="submit"
          disabled={form.formState.isSubmitting || !form.formState.isDirty}
        >
          {t("adm.save")}
        </Button>
        {status && (
          <p role={status === "failed" ? "alert" : "status"}>
            {t("adm." + status)}
          </p>
        )}
      </form>
      <fieldset className="flex flex-wrap gap-2">
        <legend className="mb-2">{t("theme")}</legend>
        {(["light", "dark", "system"] as const).map((theme) => (
          <Button
            key={theme}
            variant={theme === preference ? "default" : "outline"}
            aria-pressed={theme === preference}
            onClick={() => setTheme(theme)}
          >
            {t(theme)}
          </Button>
        ))}
      </fieldset>
    </section>
  );
}

export default function Profile() {
  const { session } = useAuth();
  return session.status === "authenticated" ? (
    <ProfileForm user={session.user} key={session.user.id} />
  ) : null;
}
