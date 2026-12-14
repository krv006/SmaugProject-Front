import { Database, LoaderCircle } from "lucide-react";
import { Alert } from "@/shared/ui/feedback";
import { Button } from "@/shared/ui/button";
import { HttpError } from "@/shared/api";
import { useLabels, type Word } from "./labels";
import { errorKey, type Engine } from "./model";
import type { Check } from "./state";

export const selectClass =
  "h-9 max-w-full rounded-md border border-input bg-surface px-2 text-[13px] outline-primary";
export function Mark({ engine }: { engine: Engine }) {
  return (
    <span
      className={
        "inline-grid size-8 shrink-0 place-items-center rounded-md " +
        {
          postgres: "bg-info-bg text-info",
          mysql: "bg-warning-bg text-warning",
          mssql: "bg-danger-bg text-danger",
          maria: "bg-success-bg text-success",
        }[engine]
      }
    >
      <Database size={18} />
    </span>
  );
}
export function Status({ value }: { value: Word }) {
  const { l } = useLabels();
  const color =
    value === "ok" || value === "passed"
      ? "bg-success-bg text-success"
      : value === "failed" || value === "rejected"
        ? "bg-danger-bg text-danger"
        : value === "running" || value === "queued"
          ? "bg-info-bg text-info"
          : "bg-elevated text-secondary-text";
  return (
    <span
      className={
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium " +
        color
      }
    >
      {value === "running" ? (
        <LoaderCircle className="size-3 animate-spin" />
      ) : (
        <span className="size-1.5 shrink-0 rounded-full bg-current" />
      )}
      {l(value)}
    </span>
  );
}
export function Feedback({ result }: { result: Check }) {
  const { l } = useLabels();
  return (
    <Alert
      tone={!result.ok ? "danger" : result.read_only ? "success" : "warning"}
    >
      {result.ok ? (
        <>
          <strong>{l("passed")}</strong> · {result.server_version}{" "}
          {l(result.read_only ? "readonly" : "warning")}
        </>
      ) : (
        l("rejected")
      )}
    </Alert>
  );
}
export function Failure({
  error,
  retry,
}: {
  error: unknown;
  retry?: () => void;
}) {
  const { l, t } = useLabels();
  const key = errorKey(error);
  return (
    <Alert tone="danger">
      {key === "forbidden" || key === "notFound" ? t(key) : l(key)}{" "}
      {error instanceof HttpError && error.requestId}{" "}
      {retry && (
        <Button variant="link" size="xs" onClick={retry}>
          {t("retry")}
        </Button>
      )}
    </Alert>
  );
}
