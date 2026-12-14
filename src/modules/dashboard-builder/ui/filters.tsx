import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { compatible, rangeValue, type CardDraft } from "@/core/dashboard";
import { canQuery } from "@/core/auth";
import {
  dashboardFilterValues,
  readQuestion,
  type DashboardFilter,
  type DataSourceOut,
  type FilterValue,
  type ResultColumn,
  type UserOut,
} from "@/shared/api";
import { useSchema, Problem } from "@/core/query";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { useDashboardLabels } from "../model/labels";
import { Panel } from "./dialogs";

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
    return options ? (
      <div className="grid gap-2">
        <Input
          aria-label={l("search")}
          type="search"
          value={term}
          onChange={(event) => search(event.target.value)}
        />
        <div className="max-h-52 overflow-auto rounded-md border p-2">
          {options
            .filter((item) =>
              String(item).toLowerCase().includes(term.toLowerCase()),
            )
            .map((item, index) => (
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

export function FilterDialog({
  filter,
  apply,
  remove,
  close,
}: {
  filter?: DashboardFilter;
  apply: (filter: DashboardFilter) => void;
  remove: () => void;
  close: () => void;
}) {
  const { l } = useDashboardLabels();
  const [name, setName] = useState(filter?.name ?? "");
  const [type, setType] = useState<DashboardFilter["type"]>(
    filter?.type ?? "date",
  );
  const [value, setValue] = useState<FilterValue | null | undefined>(
    filter?.default ?? null,
  );
  return (
    <Panel title={l("addFilter")} close={close}>
      <label>
        {l("name")}
        <Input
          value={name}
          maxLength={100}
          onChange={(event) => setName(event.target.value)}
        />
      </label>
      <label>
        {l("filterType")}
        <select
          className="ml-2 rounded-md border bg-surface p-1"
          value={type}
          onChange={(event) => {
            setType(event.target.value as DashboardFilter["type"]);
            setValue(null);
          }}
        >
          {(["date", "category", "number"] as const).map((value) => (
            <option key={value} value={value}>
              {l(value)}
            </option>
          ))}
        </select>
      </label>
      <fieldset className="grid gap-2">
        <legend>{l("defaultValue")}</legend>
        <ValueInputs
          key={type}
          type={type}
          value={value ?? null}
          set={setValue}
        />
      </fieldset>
      {value === undefined && <p role="alert">{l("invalid")}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        {filter && (
          <Button variant="outline" onClick={remove}>
            {l("remove")}
          </Button>
        )}
        <Button variant="outline" onClick={close}>
          {l("cancel")}
        </Button>
        <Button
          disabled={!name.trim() || value === undefined}
          onClick={() =>
            apply({
              id: filter?.id ?? crypto.randomUUID(),
              name: name.trim(),
              type,
              default: value,
            })
          }
        >
          {l("apply")}
        </Button>
      </div>
    </Panel>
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
        options={options.data?.values?.length ? options.data.values : undefined}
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

function sourceRef(query: unknown): {
  table_id?: string;
  question_id?: string;
} {
  if (!query || typeof query !== "object" || !("source" in query)) return {};
  const s = query.source;
  if (!s || typeof s !== "object") return {};
  return {
    table_id:
      "table_id" in s && typeof s.table_id === "string"
        ? s.table_id
        : undefined,
    question_id:
      "question_id" in s && typeof s.question_id === "string"
        ? s.question_id
        : undefined,
  };
}

export function MappingDialog({
  card,
  filters,
  user,
  sources,
  save,
  close,
}: {
  card: CardDraft;
  filters: DashboardFilter[];
  user: UserOut;
  sources: DataSourceOut[];
  save: (mappings: Record<string, string>) => void;
  close: () => void;
}) {
  const { l, t } = useDashboardLabels();
  const [mapping, setMapping] = useState<Record<string, string>>(
    Object.fromEntries(
      Object.entries(card.value.filter_mappings ?? {}).flatMap(
        ([key, value]) => (typeof value === "string" ? [[key, value]] : []),
      ),
    ),
  );
  const q = useQuery({
    queryKey: ["question-editor", user.id, card.value.question_id],
    queryFn: ({ signal }) => readQuestion(card.value.question_id!, { signal }),
    enabled: !!card.value.question_id,
  });
  const ref = sourceRef(q.data?.query_spec);
  const source = sources.find(
    (source) =>
      source.id === q.data?.data_source_id && canQuery(user, source, "builder"),
  );
  const schema = useSchema(source, user, !!ref.table_id);
  const upstream = useQuery({
    queryKey: ["question-editor", user.id, ref.question_id],
    queryFn: ({ signal }) => readQuestion(ref.question_id!, { signal }),
    enabled: !!ref.question_id,
  });
  const fields: ResultColumn[] =
    q.data?.mode === "sql"
      ? q.data.result_columns
      : (upstream.data?.result_columns ??
        schema.data?.schemas.flatMap((group) =>
          group.tables
            .filter((table) => table.id === ref.table_id)
            .flatMap((table) =>
              table.columns.map((column) => ({
                name: column.name,
                type: column.semantic_type,
              })),
            ),
        ) ??
        []);
  return (
    <Panel title={l("configure")} close={close}>
      {q.isPending || schema.isFetching || upstream.isFetching ? (
        <p role="status">{t("loading")}</p>
      ) : null}
      {q.isError && <Problem error={q.error} retry={() => void q.refetch()} />}
      {schema.isError && (
        <Problem error={schema.error} retry={() => void schema.refetch()} />
      )}
      {upstream.isError && (
        <Problem error={upstream.error} retry={() => void upstream.refetch()} />
      )}
      {!fields.length && <p>{l("fieldsMissing")}</p>}
      {filters.map((filter) => {
        const options = fields.filter((field) =>
          compatible(filter.type, field.type),
        );
        return (
          <label className="grid gap-1" key={filter.id}>
            {filter.name}
            <select
              className="rounded-md border bg-surface p-2"
              aria-label={filter.name}
              value={mapping[filter.id] ?? ""}
              onChange={(event) => {
                const column = event.target.value;
                setMapping((previous) => {
                  const next = { ...previous };
                  if (column) next[filter.id] = column;
                  else delete next[filter.id];
                  return next;
                });
              }}
            >
              <option value="">{l("noMapping")}</option>
              {mapping[filter.id] &&
                !options.some((field) => field.name === mapping[filter.id]) && (
                  <option value={mapping[filter.id]} disabled>
                    {mapping[filter.id]}
                  </option>
                )}
              {options.map((field) => (
                <option key={field.name} value={field.name}>
                  {field.name}
                </option>
              ))}
            </select>
          </label>
        );
      })}
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={close}>
          {l("cancel")}
        </Button>
        <Button onClick={() => save(mapping)}>{l("apply")}</Button>
      </div>
    </Panel>
  );
}
