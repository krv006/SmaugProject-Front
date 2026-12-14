import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useMutation } from "@tanstack/react-query";
import { useAuth } from "@/core/auth";
import type { UserOut } from "@/shared/api";
import { useTheme, setTheme } from "@/shared/theme";
import { Button } from "@/shared/ui/button";
import { Popover, PopoverTrigger, PopoverContent } from "@/shared/ui/popover";
import { Separator } from "@/shared/ui/separator";
import { paths } from "@/modules/navigation";

const locales = { uz: "O‘zbekcha", ru: "Русский", en: "English" };
const segment =
  "min-h-7 flex-1 rounded-sm px-1 py-1 text-xs hover:underline aria-pressed:bg-surface aria-pressed:font-semibold";
const link = "block w-full rounded-md px-2 py-1.5 text-left hover:bg-elevated";

export function UserMenu({ user }: { user: UserOut }) {
  const { t } = useTranslation();
  const { preference } = useTheme();
  const { logout, setLocale } = useAuth();
  const language = useMutation({ mutationFn: setLocale });
  const [open, setOpen] = useState(false);
  const name = user.full_name.trim() || user.email;
  const words = name.split(/\s+/);
  const initials = words
    .map((word) => word[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="secondary"
          size="sm"
          aria-label={name}
          title={name}
          className="max-w-44 gap-1.5 px-2 text-[13px]"
        >
          <span className="grid size-5 shrink-0 place-items-center rounded-full bg-primary-subtle text-[10px] font-semibold text-primary">
            {initials}
          </span>
          <span className="truncate">
            {words[0]}
            {words[1] && " " + words[1][0] + "."}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-[280px] space-y-2 rounded-lg bg-surface p-3 text-[13px]"
        aria-label={t("profile")}
      >
        <div className="flex items-start justify-between gap-2 px-1">
          <div className="min-w-0">
            <p className="truncate font-semibold" title={name}>
              {name}
            </p>
            <p
              className="truncate text-xs text-secondary-text"
              title={user.email}
            >
              {user.email}
            </p>
          </div>
          <span className="rounded-sm bg-primary-subtle px-1.5 text-xs font-medium text-primary">
            {t(user.role)}
          </span>
        </div>
        <Separator />
        <fieldset>
          <legend className="mb-1 text-[11px] font-semibold uppercase text-secondary-text">
            {t("theme")}
          </legend>
          <div className="flex rounded-md bg-elevated p-0.5">
            {(["light", "dark", "system"] as const).map((theme) => (
              <button
                key={theme}
                aria-pressed={theme === preference}
                onClick={() => setTheme(theme)}
                className={segment}
              >
                {t(theme)}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset disabled={language.isPending}>
          <legend className="mb-1 text-[11px] font-semibold uppercase text-secondary-text">
            {t("language")}
          </legend>
          <div className="flex rounded-md bg-elevated p-0.5">
            {(["uz", "ru", "en"] as const).map((locale) => (
              <button
                key={locale}
                lang={locale}
                aria-pressed={locale === user.locale}
                className={segment}
                onClick={() => {
                  if (locale !== user.locale) language.mutate(locale);
                }}
              >
                {locales[locale]}
              </button>
            ))}
          </div>
        </fieldset>
        {language.isError && (
          <p role="alert" className="text-danger">
            {t("saveFailed")}
          </p>
        )}
        <div>
          <Link
            className={link}
            to={paths.profile}
            onClick={() => setOpen(false)}
          >
            {t("profile")}
          </Link>
          {user.role === "admin" && (
            <Link
              className={link}
              to={paths.administration}
              onClick={() => setOpen(false)}
            >
              {t("administration")}
            </Link>
          )}
        </div>
        <Separator />
        <button
          className={link + " text-danger"}
          onClick={() => {
            setOpen(false);
            void logout().catch(() => {
              /* SessionGate presents logout errors. */
            });
          }}
        >
          {t("logout")}
        </button>
      </PopoverContent>
    </Popover>
  );
}
