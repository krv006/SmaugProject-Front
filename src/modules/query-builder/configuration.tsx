import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Columns3,
  Filter,
  Group,
  Hash,
  Plus,
  Sigma,
  SortAsc,
  Trash2,
} from "lucide-react";
import {
  AggFunc,
  FilterOp,
  GroupByStep,
  columnValues,
  type Condition,
  type ResultColumn,
} from "@/shared/api";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/shared/ui/dialog";
import {
  compatible,
  dated,
  limits,
  median,
  operators,
  outputNames,
  relative,
  valueless,
  type Draft,
  type Section,
} from "./model";
import { useLabels, type Word } from "./labels";
import { Problem } from "@/core/query";
import type { StartingData } from "./source";
import { schemaScope } from "@/core/query";

const selectStyle =
  "h-8 w-full min-w-0 rounded-md border bg-surface px-2 text-sm focus-visible:ring-2 focus-visible:ring-ring";
export function Select({
  label,
  value,
  onChange,
  items,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  items: readonly (string | readonly [string, string])[];
  placeholder?: string;
}) {
  return (
    <select
      className={selectStyle}
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    >
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {value &&
        !items.some(
          (item) => (typeof item === "string" ? item : item[0]) === value,
        ) && (
          <option value={value} disabled>
            {value}
          </option>
        )}
      {items.map((item) =>
        typeof item === "string" ? (
          <option key={item}>{item}</option>
        ) : (
          <option value={item[0]} key={item[0]}>
            {item[1]}
          </option>
        ),
      )}
    </select>
  );
}
const replace = <T,>(items: T[], index: number, value: T) =>
  items.map((item, i) => (i === index ? value : item));
const remove = <T,>(items: T[], index: number) =>
  items.filter((_, i) => i !== index);
const blankFilter: Condition = { column: "", op: "eq" };

function Delete({ action }: { action: () => void }) {
  const { l } = useLabels();
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label={l("remove")}
      onClick={action}
    >
      <Trash2 />
    </Button>
  );
}

function Samples({
  column,
  user,
  data,
  pick,
}: {
  column: string;
  user: string;
  data: StartingData;
  pick: (value: string) => void;
}) {
  const { l, t } = useLabels();
  const [term, setTerm] = useState("");
  const values = useQuery({
    queryKey: [...schemaScope(data.source.id, user), "values", column],
    queryFn: ({ signal }) => columnValues(column, { signal }),
  });
  const entries =
    values.data?.values?.filter(
      (value): value is string | number =>
        (typeof value === "string" || typeof value === "number") &&
        String(value).toLowerCase().includes(term.toLowerCase()),
    ) ?? [];
  return (
    <div className="space-y-2 rounded-md border p-2">
      <Input
        className="h-8"
        aria-label={l("values")}
        placeholder={l("search")}
        value={term}
        onChange={(event) => setTerm(event.target.value)}
      />
      {values.isPending ? (
        <p role="status">{t("loading")}</p>
      ) : values.isError ? (
        <Problem error={values.error} retry={() => void values.refetch()} />
      ) : entries.length ? (
        <div className="max-h-32 overflow-auto">
          {entries.map((value, index) => (
            <Button
              key={index}
              size="sm"
              variant="ghost"
              className="w-full justify-start"
              onClick={() => pick(String(value))}
            >
              <span className="truncate">{value === "" ? '""' : value}</span>
            </Button>
          ))}
        </div>
      ) : (
        <p className="text-muted-foreground">
          {term ? l("nothing") : l("noValues")}
        </p>
      )}
    </div>
  );
}
function FilterValue({
  filter,
  field,
  update,
  user,
  data,
}: {
  filter: Condition;
  field: ResultColumn;
  update: (value: unknown) => void;
  user: string;
  data: StartingData;
}) {
  const { l } = useLabels();
  const [samples, setSamples] = useState(false);
  const raw = filter.value;
  const { op } = filter;
  const relativeValue = relative(op);
  const [dateOnly, setDateOnly] = useState(
    () =>
      ![raw]
        .flat()
        .some((value) => typeof value === "string" && value.includes("T")),
  );
  const inputType = relativeValue
    ? "number"
    : field.type === "datetime" && !dateOnly
      ? "datetime-local"
      : dated(field.type)
        ? "date"
        : "text";
  const asText = (value: unknown) =>
    typeof value === "number" || typeof value === "string" ? String(value) : "";
  const input = (
    value: unknown,
    onChange: (value: string) => void,
    index?: number,
  ) => (
    <Input
      className="h-8"
      aria-label={l("value") + (index === undefined ? "" : " " + (index + 1))}
      type={inputType}
      inputMode={
        field.type === "number" && !relativeValue ? "decimal" : undefined
      }
      min={relativeValue ? 1 : undefined}
      max={relativeValue ? 3650 : undefined}
      value={asText(value)}
      onChange={(event) => onChange(event.target.value)}
    />
  );
  if (valueless(op)) return null;
  if (field.type === "boolean")
    return (
      <Select
        label={l("value")}
        value={typeof raw === "boolean" ? String(raw) : ""}
        items={["true", "false"]}
        placeholder={l("choose")}
        onChange={(value) =>
          update(value === "" ? undefined : value === "true")
        }
      />
    );
  const id = data.table?.columns.find((c) => c.name === field.name)?.id;
  const canSample =
    id && (field.type === "string" || field.type === "category");
  const list = Array.isArray(raw) ? raw : [];
  return (
    <div className="min-w-0 space-y-2">
      {field.type === "datetime" && !relativeValue && (
        <label className="flex gap-2">
          <input
            type="checkbox"
            checked={dateOnly}
            onChange={(event) => {
              setDateOnly(event.target.checked);
              const convert = (value: unknown) =>
                typeof value === "string"
                  ? event.target.checked
                    ? value.slice(0, 10)
                    : value.length === 10
                      ? value + "T00:00"
                      : value
                  : value;
              update(Array.isArray(raw) ? raw.map(convert) : convert(raw));
            }}
          />
          {l("dateOnly")}
        </label>
      )}
      {op === "in" ? (
        <textarea
          rows={2}
          className="w-full rounded-md border bg-surface p-2 focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={l("value")}
          placeholder={l("listHint")}
          value={list.map(asText).join("\n")}
          onChange={(event) => update(event.target.value.split("\n"))}
        />
      ) : op === "between" ? (
        <div className="grid gap-1 sm:grid-cols-2">
          {[0, 1].map((i) => (
            <div key={i}>
              {input(
                list[i],
                (value) =>
                  update(
                    i === 0 ? [value, list[1] ?? ""] : [list[0] ?? "", value],
                  ),
                i,
              )}
            </div>
          ))}
        </div>
      ) : (
        input(raw, (value) =>
          update(
            relativeValue ? (value === "" ? undefined : Number(value)) : value,
          ),
        )
      )}
      {canSample && (
        <Button
          variant="ghost"
          size="sm"
          aria-expanded={samples}
          onClick={() => setSamples(!samples)}
        >
          {l("values")}
        </Button>
      )}
      {canSample && samples && (
        <Samples
          column={id}
          data={data}
          user={user}
          pick={(value) => {
            update(op === "in" ? [...list, value] : value);
            setSamples(false);
          }}
        />
      )}
    </div>
  );
}

function FilterRow({
  filter,
  data,
  user,
  update,
  discard,
}: {
  filter: Condition;
  data: StartingData;
  user: string;
  update: (filter: Condition) => void;
  discard: () => void;
}) {
  const { l } = useLabels();
  const field = data.fields.find((c) => c.name === filter.column);
  function withOperator(
    column: string,
    op: FilterOp,
    type?: ResultColumn["type"],
  ) {
    update({
      column,
      op,
      value:
        (type === "string" || type === "category") &&
        (op === "eq" || op === "ne")
          ? ""
          : undefined,
    });
  }
  return (
    <div className="grid min-w-0 items-start gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.4fr)_auto]">
      <Select
        label={l("field")}
        value={filter.column}
        placeholder={l("choose")}
        items={data.fields.map((c) => c.name)}
        onChange={(column) => {
          const type = data.fields.find((c) => c.name === column)?.type;
          withOperator(column, type ? operators(type)[0] : "eq", type);
        }}
      />
      <Select
        label={l("operator")}
        value={filter.op}
        items={(field ? operators(field.type) : []).map(
          (op) => [op, l(op)] as const,
        )}
        placeholder={field ? undefined : l("choose")}
        onChange={(value) => {
          const op = Object.values(FilterOp).find((op) => op === value);
          if (op) withOperator(filter.column, op, field?.type);
        }}
      />
      <div className="lg:col-start-4 lg:row-start-1">
        <Delete action={discard} />
      </div>
      {field && (
        <div className="sm:col-span-2 lg:col-span-1 lg:col-start-3 lg:row-start-1">
          <FilterValue
            key={field.name + filter.op}
            data={data}
            user={user}
            filter={filter}
            field={field}
            update={(value) => update({ ...filter, value })}
          />
        </div>
      )}
    </div>
  );
}

function Step({
  name,
  error,
  icon,
  compact = false,
  children,
}: {
  name: Section;
  error: boolean;
  icon: ReactNode;
  compact?: boolean;
  children: ReactNode;
}) {
  const { l } = useLabels();
  return (
    <section
      id={"qb-" + name}
      className={
        "min-w-0 rounded-lg border bg-surface px-4 py-2.5 " +
        (error
          ? "space-y-2 border-destructive"
          : compact
            ? "flex flex-wrap items-center justify-between gap-2"
            : "space-y-2")
      }
    >
      <h2 className="flex items-center gap-2 font-semibold">
        {icon}
        {l(name)}
      </h2>
      {error && <p className="text-destructive">{l("invalidStep")}</p>}
      {children}
    </section>
  );
}

export function Configuration({
  data,
  draft,
  change,
  errors,
  user,
}: {
  data: StartingData;
  draft: Draft;
  change: (value: Draft) => void;
  errors: Section[];
  user: string;
}) {
  const { l, t } = useLabels();
  const [columns, showColumns] = useState(false);
  const [search, setSearch] = useState("");
  const [confirmSummary, setConfirmSummary] = useState<
    "group_by" | "aggregations"
  >();
  const { fields } = data;
  const summary = draft.aggregations.length > 0 || draft.group_by.length > 0;
  const set = <K extends Section>(key: K, value: Draft[K]) =>
    change({ ...draft, [key]: value });
  const error = (section: Section) => errors.includes(section);
  const stepIcon = "size-4 text-primary";
  const plus = (action: () => void, disabled: boolean, label: Word = "add") => (
    <Button size="sm" variant="outline" onClick={action} disabled={disabled}>
      <Plus />
      {l(label)}
    </Button>
  );
  const addSummary = (kind: "group_by" | "aggregations", confirmed = false) => {
    if (draft.columns && !confirmed) {
      setConfirmSummary(kind);
      return;
    }
    const base = { ...draft, columns: null };
    change(
      kind === "group_by"
        ? { ...base, group_by: [...draft.group_by, { column: "" }] }
        : { ...base, aggregations: [...draft.aggregations, { func: "count" }] },
    );
  };

  return (
    <div className="grid min-w-0 gap-3">
      <Step
        name="columns"
        compact={true}
        error={error("columns")}
        icon={<Columns3 className={stepIcon} />}
      >
        {summary ? (
          <p className="text-muted-foreground">{l("summaryColumns")}</p>
        ) : (
          <Button variant="outline" size="sm" onClick={() => showColumns(true)}>
            {draft.columns
              ? draft.columns.length + " " + l("columns")
              : l("all")}
          </Button>
        )}
        <Dialog open={columns} onOpenChange={showColumns}>
          <DialogContent>
            <DialogTitle>{l("columns")}</DialogTitle>
            <DialogDescription>
              {draft.columns?.length ?? 0} / {limits.columns} · {l("all")}
            </DialogDescription>
            <Input
              aria-label={l("search")}
              placeholder={l("search")}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <div className="max-h-72 space-y-1 overflow-auto">
              {fields
                .filter((c) =>
                  c.name.toLowerCase().includes(search.toLowerCase()),
                )
                .map((field) => {
                  const checked = draft.columns?.includes(field.name) ?? false;
                  return (
                    <label
                      key={field.name}
                      className="flex items-center gap-2 rounded border p-2"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={
                          !checked &&
                          (draft.columns?.length ?? 0) >= limits.columns
                        }
                        onChange={() => {
                          const next = checked
                            ? (draft.columns ?? []).filter(
                                (c) => c !== field.name,
                              )
                            : [...(draft.columns ?? []), field.name];
                          set("columns", next.length ? next : null);
                        }}
                      />
                      <span className="min-w-0 flex-1 wrap-anywhere font-mono">
                        {field.name}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {data.table?.columns.find((c) => c.name === field.name)
                          ?.db_type ?? field.type}{" "}
                        · {field.type}
                      </span>
                    </label>
                  );
                })}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => set("columns", null)}>
                {l("all")}
              </Button>
              <Button onClick={() => showColumns(false)}>{t("close")}</Button>
            </div>
          </DialogContent>
        </Dialog>
      </Step>
      <Step
        name="filters"
        compact={!draft.filters.length}
        error={error("filters")}
        icon={<Filter className={stepIcon} />}
      >
        {draft.filters.map((filter, index) => (
          <div key={index} className="space-y-2">
            {index > 0 && (
              <span className="rounded bg-muted px-2 py-0.5 text-xs font-semibold">
                {l("and")}
              </span>
            )}
            {"any_of" in filter ? (
              <div className="space-y-2 rounded-md border border-l-2 border-l-primary p-2">
                <div className="flex items-center justify-between">
                  <b>{l("or")}</b>
                  <Delete
                    action={() => set("filters", remove(draft.filters, index))}
                  />
                </div>
                {filter.any_of.map((condition, ci) => (
                  <div className="space-y-1" key={ci}>
                    {ci > 0 && (
                      <span className="text-xs font-semibold text-primary">
                        {l("or")}
                      </span>
                    )}
                    <FilterRow
                      filter={condition}
                      data={data}
                      user={user}
                      update={(value) =>
                        set(
                          "filters",
                          replace(draft.filters, index, {
                            any_of: replace(filter.any_of, ci, value),
                          }),
                        )
                      }
                      discard={() =>
                        set(
                          "filters",
                          filter.any_of.length === 1
                            ? remove(draft.filters, index)
                            : replace(draft.filters, index, {
                                any_of: remove(filter.any_of, ci),
                              }),
                        )
                      }
                    />
                  </div>
                ))}
                {plus(
                  () =>
                    set(
                      "filters",
                      replace(draft.filters, index, {
                        any_of: [...filter.any_of, blankFilter],
                      }),
                    ),
                  filter.any_of.length >= limits.filters,
                )}
              </div>
            ) : (
              <FilterRow
                filter={filter}
                data={data}
                user={user}
                update={(value) =>
                  set("filters", replace(draft.filters, index, value))
                }
                discard={() => set("filters", remove(draft.filters, index))}
              />
            )}
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          {plus(
            () => set("filters", [...draft.filters, blankFilter]),
            draft.filters.length >= limits.filters,
          )}
          {plus(
            () =>
              set("filters", [
                ...draft.filters,
                { any_of: [blankFilter, blankFilter] },
              ]),
            draft.filters.length >= limits.filters,
            "orGroup",
          )}
        </div>
      </Step>
      <Step
        name="aggregations"
        compact={!draft.aggregations.length}
        error={error("aggregations")}
        icon={<Sigma className={stepIcon} />}
      >
        {draft.aggregations.map((agg, index) => (
          <div
            key={index}
            className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-start gap-2"
          >
            <Select
              label={l("function")}
              value={agg.func}
              items={Object.values(AggFunc)
                .filter((f) => f !== "median" || median(data.source.engine))
                .map((f) => [f, l(f)] as const)}
              onChange={(value) => {
                const func = Object.values(AggFunc).find((f) => f === value);
                if (func)
                  set(
                    "aggregations",
                    replace(draft.aggregations, index, { ...agg, func }),
                  );
              }}
            />
            <Select
              label={l("field")}
              value={agg.column ?? ""}
              placeholder={agg.func === "count" ? l("rows") : l("choose")}
              items={fields
                .filter((c) => compatible(agg.func, c.type))
                .map((c) => c.name)}
              onChange={(column) =>
                set(
                  "aggregations",
                  replace(draft.aggregations, index, {
                    ...agg,
                    column: column || null,
                  }),
                )
              }
            />
            <Delete
              action={() =>
                set("aggregations", remove(draft.aggregations, index))
              }
            />
            <span className="col-span-2 truncate font-mono text-xs text-muted-foreground">
              {outputNames(draft, fields)[draft.group_by.length + index]}
            </span>
          </div>
        ))}
        {plus(
          () => addSummary("aggregations"),
          draft.aggregations.length >= limits.aggregations,
        )}
      </Step>
      <Step
        name="group_by"
        compact={!draft.group_by.length}
        error={error("group_by")}
        icon={<Group className={stepIcon} />}
      >
        {draft.group_by.map((group, index) => (
          <div
            key={index}
            className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-start gap-2"
          >
            <Select
              label={l("field")}
              value={group.column}
              placeholder={l("choose")}
              items={fields
                .filter((c) => c.type !== "other")
                .map((c) => c.name)}
              onChange={(column) =>
                set(
                  "group_by",
                  replace(draft.group_by, index, {
                    column,
                    step: fields.some((c) => c.name === column && dated(c.type))
                      ? group.step
                      : null,
                  }),
                )
              }
            />
            <div>
              {(!!group.step ||
                fields.some(
                  (c) => c.name === group.column && dated(c.type),
                )) && (
                <Select
                  label={l("grain")}
                  value={group.step ?? ""}
                  placeholder={l("exact")}
                  items={Object.values(GroupByStep).map(
                    (s) => [s, l(s)] as const,
                  )}
                  onChange={(value) =>
                    set(
                      "group_by",
                      replace(draft.group_by, index, {
                        ...group,
                        step:
                          Object.values(GroupByStep).find((s) => s === value) ??
                          null,
                      }),
                    )
                  }
                />
              )}
            </div>
            <Delete
              action={() => set("group_by", remove(draft.group_by, index))}
            />
          </div>
        ))}
        {plus(
          () => addSummary("group_by"),
          draft.group_by.length >= limits.group_by,
        )}
      </Step>
      <Step
        name="order_by"
        compact={!draft.order_by.length}
        error={error("order_by")}
        icon={<SortAsc className={stepIcon} />}
      >
        {draft.order_by.map((order, index) => (
          <div
            key={index}
            className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-start gap-2"
          >
            <Select
              label={l("field")}
              value={order.by}
              placeholder={l("choose")}
              items={outputNames(draft, fields).filter(Boolean)}
              onChange={(by) =>
                set(
                  "order_by",
                  replace(draft.order_by, index, { ...order, by }),
                )
              }
            />
            <Select
              label={l("order_by")}
              value={order.direction ?? "asc"}
              items={[
                ["asc", l("ascending")],
                ["desc", l("descending")],
              ]}
              onChange={(value) =>
                set(
                  "order_by",
                  replace(draft.order_by, index, {
                    ...order,
                    direction: value === "desc" ? "desc" : "asc",
                  }),
                )
              }
            />
            <Delete
              action={() => set("order_by", remove(draft.order_by, index))}
            />
          </div>
        ))}
        {plus(
          () =>
            set("order_by", [...draft.order_by, { by: "", direction: "asc" }]),
          draft.order_by.length >= limits.order_by,
        )}
      </Step>
      <Step
        name="limit"
        error={error("limit")}
        icon={<Hash className={stepIcon} />}
      >
        <Input
          type="number"
          min={1}
          max={limits.limit}
          className="h-8 max-w-40"
          aria-label={l("limit")}
          aria-invalid={error("limit")}
          value={draft.limit ?? ""}
          onChange={(event) =>
            set(
              "limit",
              event.target.value === "" ? 0 : Number(event.target.value),
            )
          }
        />
        <p className="text-xs text-muted-foreground">{l("limitHint")}</p>
      </Step>
      <Dialog
        open={!!confirmSummary}
        onOpenChange={(open) => {
          if (!open) setConfirmSummary(undefined);
        }}
      >
        <DialogContent>
          <DialogTitle>{l("summaryColumns")}</DialogTitle>
          <DialogDescription>{l("clearColumns")}</DialogDescription>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => setConfirmSummary(undefined)}
            >
              {t("cancel")}
            </Button>
            <Button
              onClick={() => {
                if (confirmSummary) addSummary(confirmSummary, true);
                setConfirmSummary(undefined);
              }}
            >
              {l("add")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
