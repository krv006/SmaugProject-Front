import { useMemo, useState, type ReactNode } from "react";
import {
  defaults,
  prepare,
  restore,
  serializeSettings,
  suggest,
  type Persisted,
  type Settings,
  type Prepared,
} from "@/core/visualization";
import type { AnalyticalQuery } from "./execution";
import type { ExecutionResult } from "./results";

export type VisualizationSlot = (value: {
  title: string;
  result?: ExecutionResult<AnalyticalQuery>;
  settings: Settings;
  prepared?: Prepared;
  update: (settings: Settings) => void;
  invalid: boolean;
  unsavable: boolean;
  failure?: unknown;
  stale: boolean;
  running: boolean;
  canRun: boolean;
  run: () => void;
  cancel?: () => void;
  close: () => void;
}) => ReactNode;

export function useQuestionVisualization(
  saved: Persisted | undefined,
  result: ExecutionResult<AnalyticalQuery> | undefined,
  initial?: Settings,
) {
  const [draft, setDraft] = useState(initial);
  const restored = useMemo(() => saved && restore(saved), [saved]);
  const data = result?.data;
  const settings = useMemo(
    () =>
      draft ??
      restored?.settings ??
      (data ? suggest(data, data.suggested_viz) : defaults("table")),
    [data, draft, restored],
  );
  const invalid = !!restored?.invalid && !draft;
  const dirty =
    !!draft &&
    (restored?.invalid ||
      JSON.stringify(draft) !== JSON.stringify(restored?.settings));
  const { variant, mapping, table } = settings;
  const prepared = useMemo(
    () => data && prepare(data, { variant, mapping, table }),
    [data, variant, mapping, table],
  );
  const payload = useMemo(() => {
    if (invalid || (!draft && saved)) return undefined;
    if (!prepared || prepared.kind === "issue") return undefined;
    return serializeSettings(settings);
  }, [prepared, draft, invalid, saved, settings]);
  return {
    settings,
    prepared,
    draft,
    update: setDraft,
    invalid,
    dirty,
    payload,
    unsavable: !!dirty && !payload,
    accept: () => setDraft(undefined),
  };
}
