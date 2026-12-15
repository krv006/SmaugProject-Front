import { useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/core/auth";
import { HttpError } from "@/shared/api";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/shared/ui/dialog";

export const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const selectStyle = "min-h-9 rounded-md border bg-background px-3";
export const denied = (error: unknown) =>
  error instanceof HttpError && [401, 403].includes(error.status ?? 0);

export function useAdminKey() {
  const { session } = useAuth();
  return [
    "administration",
    session.status === "authenticated" ? session.user.id : null,
  ];
}

export function useAdminQuery<T>(
  key: string[],
  query: (signal: AbortSignal) => Promise<T>,
  enabled = true,
) {
  const scope = useAdminKey();
  return useQuery({
    queryKey: [...scope, ...key],
    queryFn: ({ signal }) => query(signal),
    enabled,
  });
}

export function useAdminAction(onSuccess: () => void) {
  const client = useQueryClient();
  const scope = useAdminKey();
  const { t } = useTranslation();
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function run(task: () => Promise<unknown>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await task();
      await client.invalidateQueries({ queryKey: scope });
      onSuccess();
    } catch (failure) {
      if (denied(failure)) {
        await client.resetQueries({ queryKey: scope });
        setError(t("forbidden"));
      } else {
        setError(
          failure instanceof HttpError &&
            (failure.status === 409 || failure.status === 422)
            ? failure.message
            : t("adm.failed"),
        );
      }
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return { run, busy, error };
}

export function Result({
  pending,
  error,
  available,
  retry,
  children,
}: {
  pending: boolean;
  error: unknown;
  available: boolean;
  retry: () => unknown;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  if (denied(error)) return <p role="alert">{t("forbidden")}</p>;
  if (pending) return <p role="status">{t("loading")}</p>;
  return (
    <>
      {!!error && (
        <div role="alert" className="flex items-center gap-3">
          {t(
            error instanceof HttpError && error.status === 404
              ? "adm.missing"
              : "adm.failed",
          )}
          <Button variant="outline" onClick={() => void retry()}>
            {t("retry")}
          </Button>
        </div>
      )}
      {available &&
        !(error instanceof HttpError && error.status === 404) &&
        children}
    </>
  );
}

export function ActionDialog({
  title,
  description,
  close,
  busy,
  children,
}: {
  title: string;
  description?: string;
  close: () => void;
  busy: boolean;
  children: ReactNode;
}) {
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) close();
      }}
    >
      <DialogContent showCloseButton={!busy}>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription className={description ? undefined : "sr-only"}>
          {description ?? title}
        </DialogDescription>
        {children}
      </DialogContent>
    </Dialog>
  );
}

export function ConfirmAction({
  title,
  description,
  close,
  task,
  done = close,
}: {
  title: string;
  description: string;
  close: () => void;
  task: () => Promise<unknown>;
  done?: () => void;
}) {
  const { t } = useTranslation();
  const action = useAdminAction(done);
  return (
    <ActionDialog
      title={title}
      description={description}
      close={close}
      busy={action.busy}
    >
      {action.error && <p role="alert">{action.error}</p>}
      <div className="flex justify-end gap-2">
        <Button
          autoFocus
          variant="outline"
          onClick={close}
          disabled={action.busy}
        >
          {t("cancel")}
        </Button>
        <Button
          variant="destructive"
          disabled={action.busy}
          onClick={() => void action.run(task)}
        >
          {title}
        </Button>
      </div>
    </ActionDialog>
  );
}
