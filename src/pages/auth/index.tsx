import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Check, CircleAlert, Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/core/auth";
import { HttpError } from "@/shared/api";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/lib/utils";

const length = (s: string) => Array.from(s).length;
const name = z
  .string()
  .trim()
  .min(1, "required")
  .refine((s) => length(s) <= 200, "nameLength");
function schema(setup: boolean) {
  return z
    .object({
      organization_name: setup ? name : z.string(),
      full_name: setup ? name : z.string(),
      email: z
        .string()
        .trim()
        .min(1, "required")
        .pipe(z.email({ pattern: z.regexes.html5Email, error: "badEmail" })),
      password: z
        .string()
        .min(1, "required")
        .refine((s) => !setup || length(s) >= 10, "min")
        .refine((s) => length(s) <= 128, "max"),
      confirm: setup ? z.string().min(1, "required") : z.string(),
    })
    .refine((v) => !setup || v.password === v.confirm, {
      path: ["confirm"],
      message: "mismatch",
    });
}
type Values = z.infer<ReturnType<typeof schema>>;
const defaults: Values = {
  organization_name: "",
  full_name: "",
  email: "",
  password: "",
  confirm: "",
};

function useCountdown() {
  const [deadline, setDeadline] = useState(0);
  const [now, setNow] = useState(Date.now);
  const active = deadline > now;
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [active]);
  return {
    seconds: Math.max(0, Math.ceil((deadline - now) / 1000)),
    start: (delay: number) => {
      const time = Date.now();
      setNow(time);
      setDeadline(time + delay * 1000);
    },
  };
}

export default function AuthPage({ setup = false }: { setup?: boolean }) {
  const { t } = useTranslation();
  const auth = useAuth();
  const { state } = useLocation();
  const expired = auth.session.status === "expired";
  const configured =
    auth.session.status === "unauthenticated" && auth.session.configured;
  const path =
    typeof state?.returnTo === "string" ? state.returnTo.split(/[?#]/)[0] : "";
  const [visible, setVisible] = useState(false);
  const [notice, setNotice] = useState<{ key: string; id?: string }>();
  const lock = useRef(false);
  const countdown = useCountdown();
  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { isSubmitting, errors },
  } = useForm<Values>({
    defaultValues: defaults,
    resolver: zodResolver(schema(setup)),
  });
  const size = length(useWatch({ control, name: "password" }));
  const submit = handleSubmit(
    async ({ organization_name, full_name, email, password }) => {
      setNotice(undefined);
      setVisible(false);
      try {
        if (setup)
          await auth.setup({ organization_name, full_name, email, password });
        else await auth.login({ email, password });
      } catch (error) {
        const api = error instanceof HttpError ? error : undefined;
        let key = setup ? "auth.setupFailure" : "auth.failure";
        if (api && !api.status) key = "auth.offline";
        if (api?.status === 401) key = "auth.invalid";
        if (api?.status === 403) key = "forbidden";
        if (api?.status === 429) {
          key = "auth.limited";
          if (api.retryAfter) countdown.start(api.retryAfter);
        }
        if (api?.status === 422) {
          key = "auth.validation";
          for (const issue of api.validationErrors) {
            const field = issue.loc.at(-1);
            if (
              field === "email" ||
              field === "password" ||
              (setup &&
                (field === "organization_name" || field === "full_name"))
            )
              setError(field, {
                type: "server",
                message: field === "email" ? "badEmail" : "field",
              });
          }
        }
        setNotice({ key, id: api?.requestId });
      }
    },
  );
  function field(id: keyof Values, autoComplete: string) {
    const password = id === "password";
    const error = errors[id]?.message;
    const inline =
      error && !(setup && password && (error === "min" || error === "max"));
    return (
      <div>
        <Label className="mb-1.5 text-[13px]" htmlFor={id}>
          {t("auth." + (setup && id === "email" ? "adminEmail" : id))}
        </Label>
        <div className="relative">
          <Input
            {...register(id)}
            id={id}
            type={
              id === "email"
                ? "email"
                : id === "confirm" || (password && !visible)
                  ? "password"
                  : "text"
            }
            required
            autoComplete={autoComplete}
            placeholder={id === "email" ? "name@company.uz" : undefined}
            aria-invalid={!!error}
            aria-describedby={
              [
                inline ? id + "-error" : "",
                password && setup ? "requirements" : "",
              ]
                .filter(Boolean)
                .join(" ") || undefined
            }
            className={cn(
              "h-9 dark:bg-canvas md:text-[13.5px] aria-invalid:ring-2",
              password && "pr-10",
            )}
          />
          {password && (
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              className="absolute right-1 top-0.5 text-muted-foreground"
              aria-label={t(visible ? "auth.hide" : "auth.show")}
              onClick={() => setVisible(!visible)}
            >
              {visible ? <EyeOff /> : <Eye />}
            </Button>
          )}
        </div>
        {inline && (
          <p
            role="alert"
            className="mt-1 text-xs text-danger"
            id={id + "-error"}
          >
            {t("auth." + error)}
          </p>
        )}
        {setup && password && (
          <div
            id="requirements"
            aria-live="polite"
            className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground"
          >
            {(["min", "max"] as const).map((k) => {
              const passed =
                size > 0 && (k === "min" ? size >= 10 : size <= 128);
              return (
                <span
                  key={k}
                  className={cn(
                    "flex items-center gap-1",
                    passed ? "text-success" : size > 0 && "text-danger",
                  )}
                >
                  {passed ? <Check size={14} /> : <CircleAlert size={13} />}
                  {t("auth." + k)}
                </span>
              );
            })}
          </div>
        )}
      </div>
    );
  }
  const warning = notice
    ? notice.key === "auth.limited"
    : expired || configured;
  const message =
    notice?.key ?? (expired ? "expired" : configured ? "auth.conflict" : null);
  return (
    <section
      className={cn(
        "w-full border rounded-lg bg-surface p-5 sm:p-7 space-y-5 text-[13px] leading-5",
        setup ? "max-w-[460px]" : "max-w-[420px]",
      )}
    >
      <div className="space-y-1">
        {setup && (
          <p className="text-primary text-[11px] uppercase tracking-wider font-semibold">
            {t("setup")}
          </p>
        )}
        <h1 className="page-title">
          {t(setup ? "auth.create" : "auth.title")}
        </h1>
        {!message && (
          <p className="text-secondary-text">
            {t(setup ? "auth.about" : "auth.intro")}
          </p>
        )}
      </div>
      {message && (
        <div
          role="alert"
          className={cn(
            "flex gap-2 rounded-md p-3 border break-words",
            warning
              ? "bg-warning-bg text-warning border-warning/25"
              : "bg-danger-bg text-danger border-danger/25",
          )}
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0" />
          <div className="min-w-0">
            <p className="font-medium">{t(message)}</p>
            {expired && !notice && path && (
              <p>
                {t("auth.return")}{" "}
                <bdi className="font-mono text-xs break-all">{path}</bdi>
              </p>
            )}
            {notice?.id && (
              <p className="font-mono text-xs break-all">
                {t("auth.id")} · {notice.id}
              </p>
            )}
          </div>
        </div>
      )}
      <form
        noValidate
        onSubmit={async (event) => {
          event.preventDefault();
          if (lock.current || countdown.seconds) return;
          lock.current = true;
          try {
            await submit(event);
          } finally {
            lock.current = false;
          }
        }}
        aria-busy={isSubmitting}
      >
        <fieldset
          disabled={isSubmitting}
          className={cn("min-w-0", setup ? "space-y-3.5" : "space-y-4")}
        >
          {setup && field("organization_name", "organization")}
          {setup && field("full_name", "name")}
          {field("email", "username")}
          {field("password", setup ? "new-password" : "current-password")}
          {setup && field("confirm", "new-password")}
          <Button
            type="submit"
            className={cn(
              "w-full min-h-9 text-[13.5px]",
              isSubmitting
                ? "bg-primary/90! text-primary-foreground!"
                : "disabled:text-secondary-text! disabled:bg-muted!",
            )}
            loading={isSubmitting}
            disabled={!!countdown.seconds}
          >
            {countdown.seconds ? (
              <span className="tabular-nums">
                {t("auth.wait", { seconds: countdown.seconds })}
              </span>
            ) : isSubmitting ? (
              t(setup ? "auth.creating" : "auth.signing")
            ) : setup ? (
              t(notice ? "retry" : "auth.submit")
            ) : (
              t(expired ? "auth.resume" : "login")
            )}
          </Button>
        </fieldset>
      </form>
      {!setup && (
        <p className="border-t pt-3 text-[12.5px] leading-[18px] text-secondary-text">
          <span className="font-medium">{t("auth.forgot")}</span>{" "}
          {t("auth.reset")}
        </p>
      )}
    </section>
  );
}
