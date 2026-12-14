import {
  initialize,
  mappedFilters,
  rangeValue,
  type ActiveFilters,
} from "@/core/dashboard";
import type {
  CardOut,
  DashboardCreate,
  DashboardFilter,
  DashboardOut,
  DashboardSummary,
  ExportCardParams,
  FilterValue,
} from "@/shared/api";

const prefix = "filter.";
const scalar = (value: unknown) =>
  typeof value === "string" || typeof value === "boolean" || finite(value);
const finite = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

function date(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false;
  const parsed = new Date(value);
  return (
    Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

export function validatedValue(
  type: DashboardFilter["type"],
  raw: unknown,
): FilterValue | null | undefined {
  if (raw === null) return null;
  if (!raw || typeof raw !== "object" || !("op" in raw) || !("value" in raw))
    return;
  const { op, value } = raw;
  if (type === "category") {
    if (op === "eq" && scalar(value)) return { op, value };
    if (
      op === "in" &&
      Array.isArray(value) &&
      value.length &&
      value.every(scalar)
    )
      return { op, value };
  } else if (type === "number") {
    if ((op === "gte" || op === "lte" || op === "eq") && finite(value))
      return { op, value };
    if (
      op === "between" &&
      Array.isArray(value) &&
      value.length === 2 &&
      value.every(finite)
    )
      return rangeValue(type, String(value[0]), String(value[1]));
  } else if (
    op === "between" &&
    Array.isArray(value) &&
    value.length === 2 &&
    date(value[0]) &&
    date(value[1])
  ) {
    return rangeValue(type, value[0], value[1]);
  }
}

export function readFilters(
  params: URLSearchParams,
  definitions: DashboardFilter[],
): ActiveFilters {
  const values: Array<[string, FilterValue | null]> = [];
  for (const filter of definitions) {
    const raw = params.get(prefix + filter.id);
    if (raw === null || raw.length > 20_000) continue;
    try {
      const value = validatedValue(filter.type, JSON.parse(raw));
      if (value !== undefined) values.push([filter.id, value]);
    } catch {
      // An invalid URL value leaves the persisted default in effect.
    }
  }
  return Object.fromEntries(values);
}

export function writeFilters(params: URLSearchParams, values: ActiveFilters) {
  const next = new URLSearchParams(params);
  for (const key of new Set(next.keys()))
    if (key.startsWith(prefix)) next.delete(key);
  for (const id of Object.keys(values).sort())
    next.set(prefix + id, JSON.stringify(values[id]));
  return next;
}

export function cardsInReadingOrder(dashboard: DashboardOut) {
  const layouts = initialize(dashboard).cards;
  return dashboard.cards
    .map((card, index) => ({ card, layout: layouts[index].value.layout }))
    .sort((a, b) => a.layout.y - b.layout.y || a.layout.x - b.layout.x);
}

export function exportParams(
  card: Pick<CardOut, "filter_mappings">,
  values: ActiveFilters,
  format: "csv" | "xlsx",
): ExportCardParams {
  return {
    format,
    filters: JSON.stringify(mappedFilters(card.filter_mappings, values)),
  };
}

export function exportFilename(name: string, format: "csv" | "xlsx") {
  const stem = name
    .replace(/[<>:"/\\|?*\p{Cc}\p{Cf}]/gu, "_")
    .replace(/^[. ]+|[. ]+$/g, "");
  return (
    (Array.from(stem).slice(0, 100).join("") || "dashboard-card") + "." + format
  );
}

export function duplicatePayload(
  dashboard: DashboardOut,
  name: string,
  collection_id: string,
): DashboardCreate {
  const draft = initialize(dashboard);
  return {
    name: name.trim(),
    description: dashboard.description,
    collection_id,
    refresh_interval: draft.refresh_interval,
    filters: dashboard.filters,
    cards: draft.cards.map(
      ({
        value: { card_type, question_id, text, layout, filter_mappings },
      }) => ({
        card_type,
        question_id,
        text,
        layout,
        filter_mappings,
      }),
    ),
  };
}

export function discover(
  items: DashboardSummary[],
  search: string,
  collection: string,
  sort: string,
  locale: string,
) {
  const term = search.trim().toLocaleLowerCase(locale);
  return items
    .filter(
      (item) =>
        (!collection || item.collection_id === collection) &&
        [item.name, item.description].some((value) =>
          value?.toLocaleLowerCase(locale).includes(term),
        ),
    )
    .sort(
      (a, b) =>
        (sort === "updated"
          ? Date.parse(b.updated_at) - Date.parse(a.updated_at)
          : 0) ||
        a.name.localeCompare(b.name, locale) ||
        a.id.localeCompare(b.id),
    );
}
