import { expect, test, type Page } from "@playwright/test";
import { user } from "../src/test-user";
import type {
  CardIn,
  CardOut,
  DashboardOut,
  QuestionOut,
  Role,
  RunOut,
} from "../src/shared/api";

const uuid = (suffix: number) =>
  "00000000-0000-4000-8000-" + String(suffix).padStart(12, "0");
const id = uuid(10),
  collection = uuid(20),
  qid = uuid(30),
  cardId = uuid(40);
const now = "2026-12-14T08:00:00Z";
const question: QuestionOut = {
  id: qid,
  name: "Sales totals",
  description: null,
  data_source_id: null,
  collection_id: collection,
  mode: "sql",
  sql: null,
  query_spec: null,
  viz_type: "table",
  viz_settings: {},
  cache_ttl: null,
  result_columns: [{ name: "amount", type: "number" }],
  created_by: user.id,
  created_at: now,
  updated_at: now,
  can_edit: true,
};
const card: CardOut = {
  id: cardId,
  card_type: "viz",
  question_id: qid,
  question,
  text: null,
  layout: { x: 0, y: 0, w: 6, h: 8 },
  filter_mappings: {},
};
const run: RunOut = {
  execution_id: uuid(100),
  columns: question.result_columns,
  rows: [[42]],
  row_count: 1,
  duration_ms: 12,
  cached: true,
  truncated: false,
  sql: null,
  suggested_viz: "table",
};

async function setup(page: Page, role: Role = "admin", locale = "en") {
  const dashboard: DashboardOut = {
    id,
    name: "Sales dashboard",
    description: null,
    collection_id: collection,
    created_by: user.id,
    created_at: now,
    updated_at: now,
    can_edit: role !== "viewer",
    refresh_interval: 0,
    filters: [],
    cards: [],
  };
  const state = {
    dashboard,
    logs: [] as Record<string, unknown>[],
    runs: [] as Record<string, unknown>[],
    saveStatus: 200,
    resultStatus: 200,
    result: run,
    pickerStatus: 200,
  };
  let next = 60;
  await page.route("**/api/v1/**", async (route) => {
    const path = new URL(route.request().url()).pathname.slice(8);
    const method = route.request().method();
    if (path === "setup/status")
      return route.fulfill({ json: { needs_setup: false } });
    if (path === "me")
      return route.fulfill({ json: { ...user, role, locale } });
    if (path === "collections")
      return route.fulfill({
        json: [
          {
            id: collection,
            name: "Sales reports",
            is_personal: false,
            parent_id: null,
            level: role === "viewer" ? "view" : "edit",
            owner_id: null,
            created_at: now,
          },
        ],
      });
    if (path === "questions")
      return route.fulfill({ status: state.pickerStatus, json: [question] });
    if (path === "questions/" + qid) return route.fulfill({ json: question });
    if (path === "questions/" + qid + "/results")
      return route.fulfill({ json: run });
    if (path.match(/^dashboards\/[^/]+\/cards\/[^/]+\/results$/)) {
      state.runs.push(route.request().postDataJSON());
      return route.fulfill({
        status: state.resultStatus,
        json:
          state.resultStatus === 200
            ? state.result
            : { error: { message: "Query failed" } },
      });
    }
    if (path.match(/^dashboards\/[^/]+\/filters\/[^/]+\/values$/))
      return route.fulfill({
        json: { filter_id: "filter", values: ["East", "West", 0] },
      });
    if (
      (path === "dashboards" && method === "POST") ||
      (path === "dashboards/" + id && method === "PATCH")
    ) {
      const body = route.request().postDataJSON();
      state.logs.push(body);
      if (state.saveStatus !== 200)
        return route.fulfill({
          status: state.saveStatus,
          json: { error: { message: "Save failed" } },
        });
      const { cards, ...metadata } = body;
      Object.assign(state.dashboard, metadata);
      if (cards)
        state.dashboard.cards = cards.map((value: CardIn) => ({
          ...value,
          id: value.id ?? uuid(next++),
          question: value.question_id ? question : null,
          text: value.text ?? null,
          question_id: value.question_id ?? null,
          filter_mappings: value.filter_mappings ?? {},
        }));
      return route.fulfill({
        status: method === "POST" ? 201 : 200,
        json: state.dashboard,
      });
    }
    if (path === "dashboards")
      return route.fulfill({ json: [state.dashboard] });
    if (path === "dashboards/" + id)
      return route.fulfill({ json: state.dashboard });
    return route.fulfill({ json: [] });
  });
  return state;
}

const shot = (page: Page, name: string) =>
  page.screenshot({
    path: "test-results/dashboard-builder/" + name + ".png",
    animations: "disabled",
  });
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const editUrl = "/dashboards/" + id + "/edit";
test.use({ viewport: { width: 1440, height: 900 } });
test.describe.configure({ timeout: 60000 });

test("creates in collection, adds safe Markdown and a saved question, and saves layout", async ({
  page,
}) => {
  const state = await setup(page);
  await page.goto("/dashboards/new?collection=" + collection);
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByRole("combobox", { name: "Collection" }),
  ).toHaveValue(collection, { timeout: 20000 });
  await dialog.getByLabel("Name", { exact: true }).fill("Collection dashboard");
  await shot(page, "create");
  await dialog.getByRole("button", { name: "New", exact: true }).click();
  await expect(page).toHaveURL(editUrl);
  await expect(button(page, "Saved question")).toBeVisible({ timeout: 20000 });
  await shot(page, "empty");
  expect(state.logs[0].collection_id).toBe(collection);
  await button(page, "Saved question").click();
  await shot(page, "picker");
  await dialog.getByRole("button", { name: /Sales totals/ }).click();
  await expect(
    page.getByText("Save this card to preview its results."),
  ).toBeVisible();
  await button(page, "Add card").click();
  await page.getByRole("menuitem", { name: "Markdown text" }).click();
  await dialog
    .getByRole("textbox", { name: "Markdown text" })
    .fill(
      "# Notes\n\n**Revenue**\n<script>alert(1)</script>\n[unsafe](javascript:alert)",
    );
  await expect(dialog.locator("script")).toHaveCount(0);
  await expect(dialog.getByRole("link", { name: "unsafe" })).toHaveCount(0);
  await shot(page, "markdown");
  await dialog.getByRole("button", { name: "Apply", exact: true }).click();
  await button(page, "Move card").first().focus();
  await page.keyboard.press("ArrowRight");
  await button(page, "Save").click();
  await expect(page.getByText("42.00", { exact: true })).toBeVisible();
  expect(state.dashboard.cards[0].layout.x).toBe(1);
  expect(state.dashboard.cards).toHaveLength(2);
  expect(state.runs).toHaveLength(1);
  await shot(page, "populated");
  await page.reload();
  await expect(page.getByText("Revenue", { exact: true })).toBeVisible();
});

test("maps an SQL result field, filters the card, and saves independently of execution", async ({
  page,
}) => {
  const state = await setup(page, "analyst");
  state.dashboard.cards = [card];
  await page.goto(editUrl);
  await expect(page.getByText("42.00", { exact: true })).toBeVisible({
    timeout: 20000,
  });
  await button(page, "Add filter").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name", { exact: true }).fill("Amount filter");
  await dialog.getByLabel("Filter type").selectOption("number");
  await dialog.getByLabel("From", { exact: true }).fill("10");
  await shot(page, "filter-number");
  await dialog.getByRole("button", { name: "Apply", exact: true }).click();
  await button(page, "Card actions").click();
  await page.getByRole("menuitem", { name: "Map filters" }).click();
  await dialog
    .getByRole("combobox", { name: "Amount filter" })
    .selectOption("amount");
  await shot(page, "mapping");
  await dialog.getByRole("button", { name: "Apply", exact: true }).click();
  expect(state.runs).toHaveLength(1);
  await button(page, "Save").click();
  await expect(button(page, "Save")).toBeDisabled();
  await button(page, "Amount filter").click();
  await dialog.getByLabel("From", { exact: true }).fill("15");
  await dialog.getByRole("button", { name: "Apply", exact: true }).click();
  const filterId = state.dashboard.filters[0].id;
  await expect
    .poll(() => state.runs.at(-1)?.filters)
    .toEqual({ [filterId]: { op: "gte", value: 15 } });
  await expect(button(page, "Save")).toBeDisabled();
  await shot(page, "filtered");
});

test("recovers an independent card failure and retains draft after save failure", async ({
  page,
}) => {
  const state = await setup(page);
  state.dashboard.cards = [
    card,
    { ...card, id: uuid(41), layout: { x: 6, y: 0, w: 6, h: 8 } },
  ];
  state.resultStatus = 503;
  await page.goto(editUrl);
  await expect(page.getByRole("main").getByRole("alert").first()).toBeVisible({
    timeout: 20000,
  });
  await shot(page, "card-errors");
  state.resultStatus = 200;
  await button(page, "Retry").first().click();
  await expect(page.getByText("42.00", { exact: true })).toHaveCount(1);
  await button(page, "Dashboard settings").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name", { exact: true }).fill("Updated dashboard");
  await shot(page, "settings");
  await dialog.getByRole("button", { name: "Apply", exact: true }).click();
  state.saveStatus = 503;
  await button(page, "Save").click();
  await expect(
    page.getByRole("heading", { name: "Updated dashboard" }),
  ).toBeVisible();
  await expect(button(page, "Save")).toBeEnabled();
  await button(page, "Cancel").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await shot(page, "unsaved");
});

test("opens existing Dashboard from Saved Questions without changing the question", async ({
  page,
}) => {
  const state = await setup(page);
  await page.goto("/questions/" + qid);
  await page.getByRole("link", { name: "Add to dashboard" }).click();
  await page
    .getByRole("main")
    .getByRole("link", { name: "Sales dashboard" })
    .click();
  await expect(
    page.getByText("Save this card to preview its results."),
  ).toBeVisible({ timeout: 20000 });
  await button(page, "Save").click();
  await expect(page.getByText("42.00", { exact: true })).toBeVisible();
  await expect(page).toHaveURL(editUrl);
  expect(state.dashboard.cards[0].question_id).toBe(qid);
});

test("viewer cannot open editor while read-only remains available", async ({
  page,
}) => {
  const state = await setup(page, "viewer", "ru");
  state.dashboard.cards = [card];
  await page.emulateMedia({ colorScheme: "dark" });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(editUrl);
  await expect(page.getByRole("alert")).toBeVisible();
  await shot(page, "viewer-restricted");
  await page.goto("/dashboards/" + id);
  await expect(page.getByText("42,00", { exact: true })).toBeVisible({
    timeout: 20000,
  });
  await expect(page.getByRole("main").getByRole("link")).toHaveCount(0);
  await shot(page, "viewer-dark-ru");
});

test("resizes a card and persists grid bounds without repeating its result query", async ({
  page,
}) => {
  const state = await setup(page);
  state.dashboard.cards = [card];
  await page.goto(editUrl);
  await expect(page.getByText("42.00", { exact: true })).toBeVisible({
    timeout: 20000,
  });
  const handle = page.locator(".react-resizable-handle-se");
  const box = await handle.boundingBox();
  expect(box).not.toBeNull();
  if (!box) return;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + 110, box.y + 65, { steps: 8 });
  await shot(page, "resize");
  await page.mouse.up();
  await expect(button(page, "Save")).toBeEnabled();
  expect(state.runs).toHaveLength(1);
  await button(page, "Save").click();
  await expect(button(page, "Save")).toBeDisabled();
  expect(state.dashboard.cards[0].layout.w).toBeGreaterThan(6);
  expect(state.dashboard.cards[0].layout.h).toBeGreaterThan(8);
});

test("runs scheduled refresh while the editing tab is visible", async ({
  page,
}) => {
  const state = await setup(page);
  state.dashboard.cards = [card];
  state.dashboard.refresh_interval = 1;
  await page.clock.install();
  await page.goto(editUrl);
  await expect(page.getByText("42.00", { exact: true })).toBeVisible({
    timeout: 20000,
  });
  await page.clock.fastForward(61_000);
  await expect.poll(() => state.runs.length).toBe(2);
  expect(state.runs[1].use_cache).toBe(false);
  await expect(button(page, "Save")).toBeDisabled();
});

test("shows cached category choices and applies explicit clearing", async ({
  page,
}) => {
  const state = await setup(page);
  state.dashboard.cards = [{ ...card, filter_mappings: { region: "region" } }];
  state.dashboard.filters = [
    { id: "region", name: "Region", type: "category", default: null },
  ];
  await page.goto(editUrl);
  await expect(page.getByText("42.00", { exact: true })).toBeVisible({
    timeout: 20000,
  });
  await button(page, "Region").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("checkbox", { name: "East" })).toBeVisible();
  await dialog.getByRole("checkbox", { name: "East" }).check();
  await shot(page, "category");
  await dialog.getByRole("button", { name: "Apply", exact: true }).click();
  await expect
    .poll(() => state.runs.at(-1)?.filters)
    .toEqual({ region: { op: "in", value: ["East"] } });
  await page.getByRole("button", { name: /^Region/ }).click();
  await dialog.getByRole("button", { name: "Clear", exact: true }).click();
  await expect.poll(() => state.runs.at(-1)?.filters).toEqual({ region: null });
});

test("shows the question picker request failure and retries", async ({
  page,
}) => {
  const state = await setup(page);
  state.pickerStatus = 503;
  await page.goto(editUrl);
  await button(page, "Saved question").click({ timeout: 20000 });
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("alert")).toBeVisible();
  await shot(page, "picker-error");
  state.pickerStatus = 200;
  await dialog.getByRole("button", { name: "Retry" }).click();
  await expect(
    dialog.getByRole("button", { name: /Sales totals/ }),
  ).toBeVisible();
});

test("renders a saved chart and KPI in the Uzbek dark editor", async ({
  page,
}) => {
  const state = await setup(page, "admin", "uz");
  state.dashboard.cards = [
    {
      ...card,
      question: {
        ...question,
        viz_type: "bar",
        viz_settings: {
          version: 1,
          variant: "vertical",
          mapping: { x: { name: "region" }, measures: [{ name: "amount" }] },
        },
      },
    },
    {
      ...card,
      id: uuid(41),
      layout: { x: 6, y: 0, w: 6, h: 8 },
      question: {
        ...question,
        viz_type: "kpi",
        viz_settings: {
          version: 1,
          variant: "kpi",
          mapping: { measures: [{ name: "amount" }] },
        },
      },
    },
  ];
  state.result = {
    ...run,
    columns: [{ name: "region", type: "category" }, ...run.columns],
    rows: [["East", 42]],
  };
  await page.emulateMedia({ colorScheme: "dark" });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(editUrl);
  await expect(page.locator("main canvas")).toBeVisible({ timeout: 20000 });
  await expect(page.locator("main output")).toHaveText(/42/);
  expect(
    await page
      .getByRole("main")
      .evaluate((element) => element.scrollWidth <= element.clientWidth),
  ).toBe(true);
  await shot(page, "chart-kpi-dark-uz");
});

test("drags by the dedicated handle and blocks reversed date ranges", async ({
  page,
}) => {
  const state = await setup(page);
  state.dashboard.cards = [card];
  await page.goto(editUrl);
  await expect(page.getByText("42.00", { exact: true })).toBeVisible({
    timeout: 20000,
  });
  const handle = button(page, "Move card");
  const box = await handle.boundingBox();
  expect(box).not.toBeNull();
  if (!box) return;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + 220, box.y + 50, { steps: 8 });
  await shot(page, "drag");
  await page.mouse.up();
  await expect(button(page, "Save")).toBeEnabled();
  await button(page, "Add filter").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name", { exact: true }).fill("Period");
  await dialog.getByLabel("From", { exact: true }).fill("2026-12-14");
  await dialog.getByLabel("To", { exact: true }).fill("2026-12-01");
  await expect(dialog.getByRole("alert")).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Apply" })).toBeDisabled();
  await shot(page, "date-validation");
  await dialog.getByLabel("To", { exact: true }).fill("2026-12-21");
  await dialog.getByRole("button", { name: "Apply" }).click();
  await button(page, "Save").click();
  await expect(button(page, "Save")).toBeDisabled();
  expect(state.dashboard.cards[0].layout.x).toBeGreaterThan(0);
  expect(state.dashboard.filters[0].default).toEqual({
    op: "between",
    value: ["2026-12-14", "2026-12-21"],
  });
});
