import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { rangeValue } from "./model";
import {
  dashboardFilterValues,
  type DashboardFilter,
  type FilterValue,
} from "@/shared/api";
import { Problem } from "@/core/query";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Panel } from "./panel";
import { useDashboardLabels } from "./labels";

export function ValueInputs({
  type,
  value,
  set,
  options,
}: {
  type: DashboardFilter["type"];
  value: FilterValue | null;
  set: (value: FilterValue | null | undefined) => void;
  options?: unknown[];
}) {
  const { l } = useDashboardLabels();
  const bound = (index: number) =>
    Array.isArray(value?.value) &&
    (typeof value.value[index] === "number" ||
      typeof value.value[index] === "string")
      ? String(value.value[index])
      : "";
  const [lower, low] = useState(
    value?.op === "gte" || value?.op === "eq"
      ? String(value.value ?? "")
      : bound(0),
  );
  const [upper, high] = useState(
    value?.op === "lte" ? String(value.value ?? "") : bound(1),
  );
  const [term, search] = useState("");
  if (type === "category") {
    const chosen = Array.isArray(value?.value)
      ? value.value
      : value?.value !== undefined && value?.value !== null
        ? [value.value]
        : [];
    const matches = options?.filter((item) =>
      String(item).toLocaleLowerCase().includes(term.toLocaleLowerCase()),
    );
    return matches ? (
      <div className="grid gap-2">
        <Input
          aria-label={l("search")}
          type="search"
          value={term}
          onChange={(event) => search(event.target.value)}
        />
        <div className="max-h-52 overflow-auto rounded-md border p-2">
          {!matches.length && <p>{l("noMatchingValues")}</p>}
          {matches.map((item, index) => (
            <label key={index} className="flex items-center gap-2 py-1">
              <input
                type="checkbox"
                checked={chosen.some((v) => Object.is(v, item))}
                onChange={(event) => {
                  const next = event.target.checked
                    ? [...chosen, item]
                    : chosen.filter((v) => !Object.is(v, item));
                  set(next.length ? { op: "in", value: next } : null);
                }}
              />
              {String(item)}
            </label>
          ))}
        </div>
      </div>
    ) : (
      <Input
        aria-label={l("category")}
        value={value?.op === "eq" ? String(value.value ?? "") : ""}
        onChange={(event) =>
          set(
            event.target.value ? { op: "eq", value: event.target.value } : null,
          )
        }
      />
    );
  }
  return (
    <div className="grid grid-cols-2 gap-2">
      <label>
        {l("from")}
        <Input
          type={type === "date" ? "date" : "number"}
          step="any"
          value={lower}
          onChange={(event) => {
            low(event.target.value);
            set(rangeValue(type, event.target.value, upper));
          }}
        />
      </label>
      <label>
        {l("to")}
        <Input
          type={type === "date" ? "date" : "number"}
          step="any"
          value={upper}
          onChange={(event) => {
            high(event.target.value);
            set(rangeValue(type, lower, event.target.value));
          }}
        />
      </label>
    </div>
  );
}

export function ActiveFilterDialog({
  filter,
  dashboardId,
  userId,
  value,
  apply,
  close,
}: {
  filter: DashboardFilter;
  dashboardId: string;
  userId: string;
  value: FilterValue | null;
  apply: (value: FilterValue | null) => void;
  close: () => void;
}) {
  const { l, t } = useDashboardLabels();
  const [draft, set] = useState<FilterValue | null | undefined>(value);
  const options = useQuery({
    queryKey: ["dashboard-filter-values", userId, dashboardId, filter.id],
    queryFn: ({ signal }) =>
      dashboardFilterValues(dashboardId, filter.id, { signal }),
    enabled: filter.type === "category",
    retry: false,
  });
  return (
    <Panel title={filter.name} close={close}>
      {filter.type === "category" && options.isFetching && (
        <p role="status">{t("loading")}</p>
      )}
      {options.isError && (
        <Problem error={options.error} retry={() => void options.refetch()} />
      )}
      {options.isSuccess && !options.data.values?.length && (
        <p>{l("valuesMissing")}</p>
      )}
      <ValueInputs
        type={filter.type}
        value={draft ?? null}
        set={set}
        options={
          filter.type === "category" ? (options.data?.values ?? []) : undefined
        }
      />
      {draft === undefined && <p role="alert">{l("invalid")}</p>}
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={() => apply(null)}>
          {l("clear")}
        </Button>
        <Button
          disabled={draft === undefined}
          onClick={() => {
            if (draft !== undefined) apply(draft);
          }}
        >
          {l("apply")}
        </Button>
      </div>
    </Panel>
  );
}
