import { useEffect, useRef, useState } from "react";
import { useBeforeUnload, useBlocker } from "react-router-dom";

import { useWatch, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronDown, Eye, EyeOff, PlugZap } from "lucide-react";
import {
  createDataSource,
  updateDataSource,
  testConnection,
  HttpError,
  type DataSourceSaved,
} from "@/shared/api";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/shared/ui/dialog";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Alert } from "@/shared/ui/feedback";
import { useLabels, type Word } from "./labels";
import {
  initial,
  formSchema,
  engines,
  choices,
  patch,
  payload,
  errorKey,
  type Values,
  type Source,
  type Engine,
} from "./model";
import { Mark, selectClass, Feedback } from "./common";
import { remember, type Check } from "./state";

export function Picker({
  pick,
  close,
}: {
  pick: (e: Engine) => void;
  close: () => void;
}) {
  const { l, t } = useLabels();
  return (
    <Dialog open onOpenChange={close}>
      <DialogContent className="sm:max-w-[640px]">
        <DialogTitle>{t("connect")}</DialogTitle>
        <DialogDescription>{l("picker")}</DialogDescription>
        <div className="grid grid-cols-2 gap-3">
          {choices.map((e) => (
            <button
              key={e}
              onClick={() => pick(e)}
              className="flex items-center gap-3 rounded-lg border p-5 text-left hover:border-primary hover:bg-elevated"
            >
              <Mark engine={e} />
              <span>
                <strong>{engines[e][0]}</strong>
                <span className="block text-xs text-secondary-text">
                  {engines[e][1]}
                </span>
              </span>
            </button>
          ))}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={close}>
            {l("cancel")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
type Props = {
  source?: Source;
  engine: Engine;
  close: () => void;
  saved: (data: DataSourceSaved) => void;
};
export function Connection({ source, engine, close, saved }: Props) {
  const { l, t } = useLabels();
  const client = useQueryClient();
  const [show, setShow] = useState(false);
  const [advanced, setAdvanced] = useState(false);
  const [discard, setDiscard] = useState(false);
  const [busy, setBusy] = useState<"test" | "save">();
  const [result, setResult] = useState<Check>();
  const [message, setMessage] = useState("");
  const request = useRef<AbortController>();
  const leaving = useRef(false);
  const {
    register,
    handleSubmit,
    setError,
    trigger,
    getValues,
    setValue,
    control,
    formState: { errors, isDirty },
  } = useForm<Values>({
    defaultValues: initial(engine, source),
    resolver: zodResolver(formSchema),
  });
  const blocker = useBlocker(
    () => !leaving.current && (isDirty || busy === "save"),
  );
  useBeforeUnload((e) => {
    if (isDirty || busy === "save") {
      e.preventDefault();
      e.returnValue = true;
    }
  });
  useEffect(
    () => () => {
      request.current?.abort();
    },
    [],
  );
  const selected = useWatch({ control, name: "engine" });
  const feedback = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (message || result || busy === "test")
      feedback.current?.scrollIntoView({ block: "nearest" });
  }, [message, result, busy]);
  function clear() {
    request.current?.abort();
    request.current = undefined;
    setBusy(undefined);
    setResult(undefined);
    setMessage("");
  }
  function dismiss() {
    if (busy === "save") return;
    if (isDirty) setDiscard(true);
    else close();
  }
  function resume() {
    setDiscard(false);
    blocker.reset?.();
  }
  async function send(mode: "test" | "save", v: Values) {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    const { signal } = controller;
    setBusy(mode);
    setResult(undefined);
    setMessage("");
    try {
      if (mode === "test") {
        const body = payload({
          ...v,
          host: v.host.trim(),
          database: v.database.trim(),
          username: v.username.trim(),
        });
        const check = await testConnection(
          {
            engine: body.engine,
            host: body.host,
            database: body.database,
            port: body.port,
            username: body.username,
            password: body.password,
            options: body.options,
            data_source_id: source?.id,
          },
          { signal },
        );
        if (!signal.aborted) {
          setResult(check);
          if (source && !isDirty) remember(client, source, check);
        }
      } else {
        const data = source
          ? await updateDataSource(source.id, patch(v, source), { signal })
          : await createDataSource(payload(v), { signal });
        if (!signal.aborted) {
          leaving.current = true;
          saved(data);
        }
      }
    } catch (e) {
      if (signal.aborted) return;
      const key = errorKey(e);
      setMessage(
        (key === "forbidden" || key === "notFound" ? t(key) : l(key)) +
          (e instanceof HttpError && e.requestId ? " · " + e.requestId : ""),
      );
      if (e instanceof HttpError) {
        if (source && !isDirty && e.code === "CONNECTION_FAILED")
          remember(client, source, { ok: false, read_only: false });
        for (const issue of e.validationErrors) {
          const k = issue.loc.at(-1);
          if (typeof k === "string" && Object.hasOwn(formSchema.shape, k)) {
            setError(k as keyof Values, { message: "invalid" });
            if (
              ["timeout_seconds", "pool_size", "schemas", "max_rows"].includes(
                k,
              )
            )
              setAdvanced(true);
          }
        }
      }
    } finally {
      if (request.current === controller) {
        request.current = undefined;
        setBusy(undefined);
      }
    }
  }
  async function test() {
    const keys = (Object.keys(formSchema.shape) as (keyof Values)[]).filter(
      (k) => k !== "name",
    );
    if (await trigger(keys, { shouldFocus: true }))
      void send("test", getValues());
    else setAdvanced(true);
  }
  function field(
    k: Exclude<keyof Values, "engine" | "ssl_mode" | "schemas">,
    numeric = false,
  ) {
    const [code, max] = errors[k]?.message?.split(" ") ?? [];
    const secret = k === "password";
    return (
      <div className="min-w-0 space-y-1">
        <label className="font-medium" htmlFor={"ds-" + k}>
          {l(k)}
        </label>
        <div className="relative">
          <Input
            autoComplete={secret ? "new-password" : "off"}
            className={secret ? "pr-10" : ""}
            id={"ds-" + k}
            aria-invalid={!!code}
            type={numeric ? "number" : secret && !show ? "password" : "text"}
            {...register(k, { valueAsNumber: numeric })}
          />
          {secret && (
            <Button
              type="button"
              className="absolute top-0 right-0"
              size="icon"
              variant="ghost"
              aria-label={l(show ? "hide" : "show")}
              onClick={() => setShow(!show)}
            >
              {show ? <EyeOff /> : <Eye />}
            </Button>
          )}
        </div>
        {code && (
          <span role="alert" className="text-xs text-danger">
            {l(code as Word)} {code === "range" ? "1–" : ""}
            {max}
          </span>
        )}
      </div>
    );
  }
  return (
    <Dialog open onOpenChange={dismiss}>
      <DialogContent
        className="top-0 right-0 left-auto flex h-dvh max-h-dvh translate-x-0 translate-y-0 flex-col gap-0 rounded-none p-0 text-[13px] sm:max-w-[520px]"
        showCloseButton={busy !== "save"}
      >
        <header className="border-b p-5 pr-12">
          <DialogTitle className="flex items-center gap-3 wrap-anywhere">
            <Mark engine={selected} />
            {source
              ? l("edit") + " · " + source.name
              : t("connect") + " · " + engines[selected][0]}
          </DialogTitle>
          <DialogDescription className="mt-2">{l("guide")}</DialogDescription>
        </header>
        <form
          className="flex min-h-0 flex-1 flex-col"
          noValidate
          onChange={clear}
          onSubmit={(event) =>
            void handleSubmit(
              (v) => send("save", v),
              () => setAdvanced(true),
            )(event)
          }
        >
          <div className="min-h-0 flex-1 overflow-y-auto p-5">
            <fieldset className="space-y-4" disabled={!!busy}>
              {field("name")}
              <label className="grid gap-1 font-medium">
                {l("engine")}
                <select
                  className={selectClass}
                  disabled={!!source}
                  {...register("engine", {
                    onChange: (e) => {
                      const next = e.target.value as Engine;
                      if (getValues("port") === engines[selected][2])
                        setValue("port", engines[next][2], {
                          shouldDirty: true,
                        });
                    },
                  })}
                >
                  {choices.map((e) => (
                    <option key={e} value={e}>
                      {source && e === "mysql"
                        ? "MySQL / MariaDB"
                        : engines[e][0]}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-[1fr_110px] gap-3">
                {field("host")}
                {field("port", true)}
              </div>
              {field("database")}
              {field("username")}
              {field("password")}
              {source?.has_password && (
                <p className="text-xs text-secondary-text">{l("stored")}</p>
              )}
              <label className="grid gap-1 font-medium">
                {l("ssl")}
                <select className={selectClass} {...register("ssl_mode")}>
                  {(["disabled", "require", "verify"] as const).map((k) => (
                    <option key={k} value={k}>
                      {l(k)}
                    </option>
                  ))}
                </select>
              </label>
              <button
                className="flex w-full items-center justify-between border-t pt-4 font-semibold"
                type="button"
                aria-expanded={advanced}
                onClick={() => setAdvanced(!advanced)}
              >
                {l("advanced")}
                <ChevronDown
                  className={advanced ? "rotate-180" : ""}
                  size={16}
                />
              </button>
              <div hidden={!advanced} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  {field("timeout_seconds", true)}
                  {field("max_rows", true)}
                </div>
                <p className="text-xs text-secondary-text">{l("cap")}</p>
                {field("pool_size", true)}
                <label className="grid gap-1 font-medium">
                  {l("schemas")}
                  <textarea
                    className="rounded-md border bg-surface p-2"
                    {...register("schemas")}
                  />
                </label>
                <p className="text-xs text-secondary-text">{l("hint")}</p>
                <p className="border-t pt-3 text-xs text-secondary-text">
                  {l("ssh")}
                </p>
              </div>
            </fieldset>
            <div
              ref={feedback}
              aria-live="polite"
              className="mt-4 wrap-anywhere"
            >
              {busy === "test" && <Alert tone="info">{l("testing")}</Alert>}
              {result && <Feedback result={result} />}
              {!message && !result && !busy && (
                <p className="text-xs text-secondary-text">
                  {l("connection")} · {l("untested")}
                </p>
              )}
              {message && <Alert tone="danger">{message}</Alert>}
            </div>
          </div>
          <footer className="flex items-center justify-end gap-2 border-t p-4">
            <Button
              className="mr-auto"
              type="button"
              loading={busy === "test"}
              disabled={!!busy}
              variant="outline"
              onClick={() => void test()}
            >
              <PlugZap />
              {l("test")}
            </Button>
            <Button
              variant="ghost"
              disabled={busy === "save"}
              type="button"
              onClick={dismiss}
            >
              {l("cancel")}
            </Button>
            <Button
              type="submit"
              loading={busy === "save"}
              disabled={!!busy || (!!source && !isDirty)}
            >
              {l("save")}
            </Button>
          </footer>
        </form>
        <Dialog
          open={discard || blocker.state === "blocked"}
          onOpenChange={resume}
        >
          <DialogContent>
            <DialogTitle>{l("unsaved")}</DialogTitle>
            <DialogDescription>{l("lost")}</DialogDescription>
            <DialogFooter>
              <Button variant="outline" onClick={resume}>
                {l("cancel")}
              </Button>
              <Button
                variant="destructive"
                disabled={busy === "save"}
                onClick={() => {
                  leaving.current = true;
                  if (blocker.proceed) blocker.proceed();
                  else close();
                }}
              >
                {l("discard")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </DialogContent>
    </Dialog>
  );
}
