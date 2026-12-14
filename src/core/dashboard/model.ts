import type {
  CardIn,
  CardQuestion,
  DashboardOut,
  DashboardUpdate,
  Layout,
  DashboardFilter,
  FilterValue,
} from "@/shared/api";

export const columns = 12;
export const rowHeight = 32;
export const gutter = 12;
export const intervals = [0, 1, 5, 15, 60] as const;
export const cardLimit = 50;
export const filterLimit = 20;
export function cardQuestion({
  id,
  name,
  description,
  viz_type,
  viz_settings,
  result_columns,
}: CardQuestion): CardQuestion {
  return { id, name, description, viz_type, viz_settings, result_columns };
}

export type CardDraft = {
  key: string;
  question: CardQuestion | null;
  value: CardIn;
};
export type Draft = {
  name: string;
  description: string;
  collection_id: string;
  refresh_interval: (typeof intervals)[number];
  cards: CardDraft[];
  filters: DashboardFilter[];
};
export type ActiveFilters = Record<string, FilterValue | null>;

const bounded = (
  value: number | undefined,
  min: number,
  max: number,
  fallback: number,
) =>
  Number.isFinite(value)
    ? Math.max(min, Math.min(max, Math.trunc(value!)))
    : fallback;

export function fit(layout: Partial<Layout>): Layout {
  const w = bounded(layout.w, 2, columns, 6);
  return {
    x: bounded(layout.x, 0, columns - w, 0),
    y: bounded(layout.y, 0, 10000, 0),
    w,
    h: bounded(layout.h, 3, 100, 8),
  };
}

export function overlaps(a: Layout, b: Layout) {
  return (
    a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
  );
}

export function normalizeLayouts(cards: CardDraft[]): CardDraft[] {
  const placed: Layout[] = [];
  return cards.map((card) => {
    const layout = fit(card.value.layout);
    while (placed.some((other) => overlaps(layout, other))) {
      const collisions = placed.filter((other) => overlaps(layout, other));
      layout.y = Math.max(...collisions.map((other) => other.y + other.h));
    }
    if (layout.y > 10000) {
      layout.x = 0;
      layout.y = 0;
      while (placed.some((other) => overlaps(layout, other))) layout.y++;
    }
    placed.push(layout);
    return { ...card, value: { ...card.value, layout } };
  });
}

export function initialize(dashboard: DashboardOut): Draft {
  return {
    name: dashboard.name,
    description: dashboard.description ?? "",
    collection_id: dashboard.collection_id,
    refresh_interval:
      intervals.find((value) => value === dashboard.refresh_interval) ?? 0,
    filters: dashboard.filters,
    cards: normalizeLayouts(
      dashboard.cards.map((card) => ({
        key: card.id,
        question: card.question,
        value: {
          id: card.id,
          card_type: card.card_type,
          question_id: card.question_id,
          text: card.text,
          layout: fit(card.layout),
          filter_mappings: card.filter_mappings,
        },
      })),
    ),
  };
}

export function appendCard(
  cards: CardDraft[],
  card: Omit<CardIn, "layout">,
  question: CardQuestion | null,
) {
  if (cards.length >= cardLimit) return cards;
  const occupied = cards.map((row) => row.value.layout);
  const rows = [...new Set([0, ...occupied.map((row) => row.y + row.h)])].sort(
    (a, b) => a - b,
  );
  const slots = rows.flatMap((y) =>
    Array.from({ length: columns - 6 + 1 }, (_, x) => fit({ x, y })),
  );
  const layout =
    slots.find((slot) => !occupied.some((other) => overlaps(slot, other))) ??
    fit({ y: 10000 });
  return normalizeLayouts([
    ...cards,
    { key: crypto.randomUUID(), value: { ...card, layout }, question },
  ]);
}

export function removeFilter(draft: Draft, id: string): Draft {
  return {
    ...draft,
    filters: draft.filters.filter((filter) => filter.id !== id),
    cards: draft.cards.map((card) => {
      const mappings = { ...card.value.filter_mappings };
      delete mappings[id];
      return { ...card, value: { ...card.value, filter_mappings: mappings } };
    }),
  };
}

export function payload(draft: Draft): DashboardUpdate {
  return {
    name: draft.name.trim(),
    description: draft.description.trim() || null,
    collection_id: draft.collection_id,
    refresh_interval: draft.refresh_interval,
    filters: draft.filters,
    cards: draft.cards.map(({ value }) => value),
  };
}

export function normalizeFilters(
  filters: DashboardFilter[],
  values: ActiveFilters,
) {
  return Object.fromEntries(
    filters
      .filter((filter) => Object.hasOwn(values, filter.id))
      .map((filter) => [filter.id, values[filter.id]])
      .sort(([a], [b]) => String(a).localeCompare(String(b))),
  ) as ActiveFilters;
}

export const mappedFilters = (
  mappings: Record<string, string>,
  input: ActiveFilters,
): ActiveFilters =>
  Object.fromEntries(Object.entries(input).filter(([id]) => !!mappings[id]));

export function compatible(type: DashboardFilter["type"], column: string) {
  return {
    date: ["date", "datetime"],
    number: ["number"],
    category: ["string", "category", "id", "boolean"],
  }[type].includes(column);
}

export function rangeValue(
  type: "date" | "number",
  lower: string,
  upper: string,
): FilterValue | null | undefined {
  if (!lower && !upper) return null;
  if (type === "date") {
    if (
      !/^\d{4}-\d\d-\d\d$/.test(lower) ||
      !/^\d{4}-\d\d-\d\d$/.test(upper) ||
      lower > upper
    )
      return undefined;
    return { op: "between", value: [lower, upper] };
  }
  const a = Number(lower);
  const b = Number(upper);
  if (
    (lower && !Number.isFinite(a)) ||
    (upper && !Number.isFinite(b)) ||
    (lower && upper && a > b)
  )
    return undefined;
  return lower && upper
    ? { op: "between", value: [a, b] }
    : lower
      ? { op: "gte", value: a }
      : { op: "lte", value: b };
}
