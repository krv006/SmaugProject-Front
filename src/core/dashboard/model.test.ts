import { describe, expect, it } from "vitest";
import type { DashboardOut } from "@/shared/api";
import {
  appendCard,
  compatible,
  fit,
  initialize,
  mappedFilters,
  normalizeFilters,
  overlaps,
  payload,
  rangeValue,
  removeFilter,
} from "./model";
import { safeLink } from "./markdown";

const dashboard: DashboardOut = {
  id: "d",
  name: "Report",
  description: null,
  collection_id: "c",
  created_at: "",
  updated_at: "",
  created_by: null,
  can_edit: true,
  refresh_interval: 5,
  filters: [
    {
      id: "f",
      name: "Amount",
      type: "number",
      default: { op: "gte", value: 5 },
    },
  ],
  cards: [
    {
      id: "a",
      card_type: "text",
      question_id: null,
      question: null,
      text: "Hello",
      layout: { x: 11, y: 0, w: 5, h: 8 },
      filter_mappings: {},
    },
    {
      id: "b",
      card_type: "text",
      question_id: null,
      question: null,
      text: "World",
      layout: { x: 7, y: 0, w: 5, h: 8 },
      filter_mappings: {},
    },
  ],
};
describe("dashboard contracts", () => {
  it("normalizes persisted positions and keeps stable identities", () => {
    const draft = initialize(dashboard);
    expect(draft.cards.map((card) => card.key)).toEqual(["a", "b"]);
    expect(
      overlaps(draft.cards[0].value.layout, draft.cards[1].value.layout),
    ).toBe(false);
    expect(fit({ x: 11, y: -50, w: 14, h: 200 })).toEqual({
      x: 0,
      y: 0,
      w: 12,
      h: 100,
    });
    expect(payload(draft).refresh_interval).toBe(5);
  });
  it("binds temporary rendering keys to new cards without sending them as backend IDs", () => {
    const draft = initialize(dashboard);
    const cards = appendCard(
      draft.cards,
      { card_type: "text", text: "New" },
      null,
    );
    expect(cards[2].key).toBeTruthy();
    expect(payload({ ...draft, cards }).cards?.[2].id).toBeUndefined();
    expect(draft.cards).toHaveLength(2);
  });
  it("cleans mappings on filter removal", () => {
    const draft = initialize(dashboard);
    draft.cards[0].value.filter_mappings = { f: "amount", another: "category" };
    const changed = removeFilter(draft, "f");
    expect(changed.filters).toEqual([]);
    expect(changed.cards[0].value.filter_mappings).toEqual({
      another: "category",
    });
  });
  it("validates ranges and handles explicit clear without persisting temporary values", () => {
    expect(rangeValue("number", "0", "")).toEqual({ op: "gte", value: 0 });
    expect(rangeValue("date", "2026-12-12", "2026-12-01")).toBeUndefined();
    expect(rangeValue("number", "9", "2")).toBeUndefined();
    expect(rangeValue("date", "", "")).toBeNull();
    expect(compatible("number", "id")).toBe(false);
    expect(compatible("date", "datetime")).toBe(true);
    const normalized = normalizeFilters(dashboard.filters, {
      f: null,
      old: { op: "eq", value: 5 },
    });
    expect(mappedFilters({ f: "amount" }, normalized)).toEqual({ f: null });
    expect(mappedFilters({}, normalized)).toEqual({});
    expect(initialize(dashboard).filters[0].default?.value).toBe(5);
  });
  it("restricts Markdown links to approved schemes", () => {
    expect(safeLink("javascript:alert(1)")).toBeUndefined();
    expect(safeLink("data:text/html,test")).toBeUndefined();
    expect(safeLink("//example.test")).toBeUndefined();
    expect(safeLink("https://example.test")).toBe("https://example.test/");
  });
});
