import { useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  cancelQuery,
  HttpError,
  runQuery,
  type CompileRequest,
} from "@/shared/api";
import type { ExecutionResult } from "./results";

type Cancellation = "cancelling" | "accepted" | "terminal" | "cancelFailed";
const terminalStatus = (error: unknown, status: number) =>
  error instanceof HttpError && error.status === status;

export type SqlQuery = { data_source_id: string; sql: string };
export type AnalyticalQuery = CompileRequest | SqlQuery;
export const queryBody = (query: AnalyticalQuery) =>
  "sql" in query
    ? { ...query, mode: "sql" as const }
    : { ...query, mode: "builder" as const };
export function useExecution<Q extends AnalyticalQuery = CompileRequest>() {
  const active = useRef<string>();
  const [running, setRunning] = useState<{ id: string; started: number }>();
  const [result, setResult] = useState<ExecutionResult<Q>>();
  const [cancel, setCancel] = useState<Cancellation>();
  const [completed, setCompleted] = useState(false);
  const [failure, setFailure] = useState<{
    id: string;
    error: unknown;
    query: Q;
    selection?: { editorText: string };
  }>();
  const execution = useMutation({
    retry: false,
    mutationFn: ({ query, id }: { query: Q; id: string }) =>
      runQuery({ ...queryBody(query), execution_id: id }),
  });
  const requested = useRef<string>();
  async function run(query: Q, selection?: { editorText: string }) {
    if (active.current) return;
    const id = crypto.randomUUID();
    const snapshot = structuredClone(query);
    active.current = id;
    setRunning({ id, started: Date.now() });
    setFailure(undefined);
    setCancel(undefined);
    setCompleted(false);
    try {
      const response = await execution.mutateAsync({ query: snapshot, id });
      if (active.current === id) {
        // Never use the echoed SQL for preview. Compilation has its own permission gate.
        setResult({
          query: snapshot,
          selection,
          data: { ...response, sql: null },
        });
        setCompleted(requested.current === id);
      }
    } catch (error) {
      if (active.current === id)
        setFailure({ id, error, query: snapshot, selection });
      return error;
    } finally {
      if (active.current === id) {
        active.current = undefined;
        requested.current = undefined;
        setRunning(undefined);
        setCancel(undefined);
      }
    }
  }
  async function stop() {
    const id = active.current;
    if (!id || requested.current === id) return;
    requested.current = id;
    setCancel("cancelling");
    const status = await requestQueryCancellation(
      id,
      () => active.current === id,
    );
    if (status && active.current === id) setCancel(status);
  }
  return { run, stop, result, running, cancel, completed, failure };
}

// A synchronous analytical request can still be registering when Cancel is pressed.
export async function requestQueryCancellation(
  id: string,
  isActive: () => boolean,
) {
  for (const delay of [0, 200, 500, 900]) {
    if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
    if (!isActive()) return;
    try {
      await cancelQuery(id);
      return "accepted" as const;
    } catch (error) {
      if (!isActive()) return;
      if (terminalStatus(error, 404) && delay !== 900) continue;
      return terminalStatus(error, 409)
        ? ("terminal" as const)
        : ("cancelFailed" as const);
    }
  }
}
