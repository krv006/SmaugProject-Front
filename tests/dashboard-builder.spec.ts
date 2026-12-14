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
  archive = uuid(21),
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
    listStatus: 200,
    detailStatus: 200,
    exportStatus: 200,
    exports: [] as URL[],
    deleted: false,
    copy: undefined as DashboardOut | undefined,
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
          {
            id: archive,
            name: "Archive",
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
    if (path.match(/^dashboards\/[^/]+\/cards\/[^/]+\/export$/)) {
      state.exports.push(new URL(route.request().url()));
      if (state.exportStatus !== 200)
        return route.fulfill({
          status: state.exportStatus,
          json: { error: { message: "Export failed" } },
        });
      return route.fulfill({
        contentType: "application/octet-stream",
        body: "fixture-export",
      });
    }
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
      const target =
        method === "POST" && body.name === "Sales copy"
          ? { ...state.dashboard, id: uuid(11) }
          : state.dashboard;
      if (target !== state.dashboard) state.copy = target;
      Object.assign(target, metadata);
      if (cards)
        target.cards = cards.map((value: CardIn) => ({
          ...value,
          id: value.id ?? uuid(next++),
          question: value.question_id ? question : null,
          text: value.text ?? null,
          question_id: value.question_id ?? null,
          filter_mappings: value.filter_mappings ?? {},
        }));
      return route.fulfill({
        status: method === "POST" ? 201 : 200,
        json: target,
      });
    }
    if (path === "dashboards/" + uuid(11) && state.copy)
      return route.fulfill({ json: state.copy });
    if (path === "dashboards/" + id && method === "DELETE") {
      state.deleted = true;
      return route.fulfill({ status: 204 });
    }
    if (path === "dashboards")
      return route.fulfill({
        status: state.listStatus,
        json:
          state.listStatus !== 200
            ? { error: { message: "List failed" } }
            : state.deleted
              ? []
              : [state.dashboard],
      });
    if (path === "dashboards/" + id)
      return route.fulfill({
        status: state.detailStatus,
        json:
          state.detailStatus === 200
            ? state.dashboard
            : { error: { message: "Dashboard denied" } },
      });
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
  await expect(
    page.getByRole("main").getByRole("link", { name: "Редактировать" }),
  ).toHaveCount(0);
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

const viewerUrl = "/dashboards/" + id;
const viewerShot = (page: Page, name: string) =>
  page.screenshot({
    path: "test-results/dashboard-viewer/" + name + ".png",
    animations: "disabled",
  });

function viewerCards(state: Awaited<ReturnType<typeof setup>>) {
  state.dashboard.filters = [
    {
      id: "region",
      type: "category",
      name: "Region",
      default: { op: "eq", value: "East" },
    },
    { id: "amount", type: "number", name: "Amount" },
    { id: "dates", type: "date", name: "Dates" },
  ];
  state.dashboard.cards = [
    {
      ...card,
      filter_mappings: { region: "region", amount: "amount", dates: "date" },
    },
    {
      ...card,
      id: uuid(41),
      question: { ...question, name: "Unfiltered sales" },
      layout: { x: 6, y: 0, w: 6, h: 8 },
    },
    {
      ...card,
      id: uuid(42),
      card_type: "text",
      question_id: null,
      question: null,
      text: "## Executive notes",
      layout: { x: 0, y: 8, w: 12, h: 4 },
    },
  ];
}

test("viewer discovery searches, filters and distinguishes a failed list from an empty list", async ({
  page,
}) => {
  const state = await setup(page);
  state.listStatus = 500;
  await page.goto("/dashboards");
  await expect(page.getByRole("alert")).toBeVisible({ timeout: 20_000 });
  await viewerShot(page, "discovery-error");
  state.listStatus = 200;
  await button(page, "Retry").click();
  await expect(page.getByRole("table")).toBeVisible();
  await viewerShot(page, "discovery");
  await page
    .getByRole("combobox", { name: "Collection" })
    .selectOption(collection);
  await page.getByRole("searchbox").fill("missing");
  await expect(page.getByText("No matching dashboards")).toBeVisible();
  await viewerShot(page, "discovery-filtered");
  await button(page, "Reset filters").click();
  await expect(
    page.getByRole("link", { name: "Sales dashboard" }),
  ).toBeVisible();
});

test("viewer filters mapped cards, restores history and exports the same filter context", async ({
  page,
}) => {
  const state = await setup(page);
  viewerCards(state);
  await page.goto(viewerUrl);
  await expect(
    page.getByRole("heading", { name: "Executive notes" }),
  ).toBeVisible({ timeout: 20_000 });
  await expect.poll(() => state.runs.length).toBe(2);
  await viewerShot(page, "executive");
  await page.getByRole("button", { name: /^Region/ }).click();
  await page.getByRole("checkbox", { name: "West" }).check();
  await viewerShot(page, "category");
  await button(page, "Apply").click();
  await expect.poll(() => state.runs.length).toBe(3);
  await expect(page).toHaveURL(/filter.region=/);
  expect(state.runs.at(-1)?.filters).toEqual({
    region: { op: "in", value: ["East", "West"] },
  });
  const mapped = page.locator('[data-dashboard-card="' + cardId + '"]');
  await mapped.getByRole("button", { name: "Expand card" }).click();
  const expanded = page.getByRole("dialog");
  await expect(expanded.getByRole("table")).toBeVisible();
  await viewerShot(page, "expanded");
  for (const format of ["CSV", "XLSX"]) {
    const download = page.waitForEvent("download");
    await expanded
      .getByRole("button", { name: "Export filtered results · " + format })
      .click();
    expect((await download).suggestedFilename()).toBe(
      "Sales totals." + format.toLowerCase(),
    );
  }
  for (const url of state.exports)
    expect(JSON.parse(url.searchParams.get("filters")!)).toEqual({
      region: { op: "in", value: ["East", "West"] },
    });
  expect(state.runs).toHaveLength(3);
  state.exportStatus = 500;
  await expanded
    .getByRole("button", { name: "Export filtered results · CSV" })
    .click();
  await expect(expanded.getByRole("alert")).toBeVisible();
  await viewerShot(page, "export-error");
  await page.keyboard.press("Escape");
  await page.goBack();
  await expect(page.getByRole("button", { name: /^Region/ })).not.toContainText(
    "West",
  );
  await page.goForward();
  await expect(page.getByRole("button", { name: /^Region/ })).toContainText(
    "West",
  );
  await page.reload();
  await expect(page.getByRole("button", { name: /^Region/ })).toContainText(
    "West",
  );
  await button(page, "Reset filters").click();
  await expect(page).not.toHaveURL(/filter.region=/);
  expect(state.logs).toEqual([]);
});

test("viewer applies validated date and numeric ranges and refreshes independently", async ({
  page,
}) => {
  const state = await setup(page);
  viewerCards(state);
  await page.goto(viewerUrl);
  await expect.poll(() => state.runs.length, { timeout: 20_000 }).toBe(2);
  await page.getByRole("button", { name: /^Dates/ }).click();
  await page.getByLabel("From", { exact: true }).fill("2026-12-01");
  await page.getByLabel("To", { exact: true }).fill("2026-12-08");
  await viewerShot(page, "date-range");
  await button(page, "Apply").click();
  await expect.poll(() => state.runs.length).toBe(3);
  await page.getByRole("button", { name: /^Amount/ }).click();
  await page.getByLabel("From", { exact: true }).fill("-10.5");
  await page.getByLabel("To", { exact: true }).fill("0");
  await viewerShot(page, "number-range");
  await button(page, "Apply").click();
  await expect.poll(() => state.runs.length).toBe(4);
  expect(state.runs.at(-1)?.filters).toEqual({
    dates: { op: "between", value: ["2026-12-01", "2026-12-08"] },
    amount: { op: "between", value: [-10.5, 0] },
  });
  await button(page, "Refresh").click();
  await expect.poll(() => state.runs.length).toBe(6);
  expect(state.runs.slice(-2).every((run) => run.use_cache === false)).toBe(
    true,
  );
  state.resultStatus = 403;
  await button(page, "Refresh").click();
  await expect(page.getByRole("table")).toHaveCount(0);
  expect(state.logs).toEqual([]);
});

test("viewer preserves tablet reading order and Builder links without persisting layout", async ({
  page,
}) => {
  const state = await setup(page);
  viewerCards(state);
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto(viewerUrl);
  await expect(
    page.getByRole("heading", { name: "Executive notes" }),
  ).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("table")).toHaveCount(2);
  await viewerShot(page, "tablet-landscape");
  await page.setViewportSize({ width: 768, height: 1024 });
  await viewerShot(page, "tablet-portrait");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    768,
  );
  expect(
    await page
      .locator("[data-dashboard-card]")
      .evaluateAll((cards) =>
        cards.map((item) => item.getAttribute("data-dashboard-card")),
      ),
  ).toEqual([cardId, uuid(41), uuid(42)]);
  expect(state.runs).toHaveLength(2);
  expect(state.logs).toEqual([]);
  await page.getByRole("link", { name: "Edit dashboard", exact: true }).click();
  await expect(page).toHaveURL(/\/edit$/);
});

test("dashboard metadata updates do not replace cards and deletion returns to discovery", async ({
  page,
}) => {
  const state = await setup(page);
  viewerCards(state);
  await page.goto(viewerUrl);
  await expect(
    page.getByRole("heading", { name: "Sales dashboard" }),
  ).toBeVisible({ timeout: 20_000 });
  await page.locator("header").getByRole("button", { name: "Actions" }).click();
  await page.getByRole("menuitem", { name: "Edit metadata or move" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Quarterly sales");
  await viewerShot(page, "metadata");
  await button(page, "Apply").click();
  await expect(
    page.getByRole("heading", { name: "Quarterly sales" }),
  ).toBeVisible();
  expect(state.logs.at(-1)).toEqual({
    name: "Quarterly sales",
    description: null,
    collection_id: collection,
  });
  await page.locator("header").getByRole("button", { name: "Actions" }).click();
  await page.getByRole("menuitem", { name: "Delete dashboard" }).click();
  await expect(
    page.getByRole("dialog").getByText("Quarterly sales"),
  ).toBeVisible();
  await viewerShot(page, "delete");
  await button(page, "Delete").click();
  await expect(page).toHaveURL(/\/dashboards$/);
  await expect(page.getByText("No saved dashboards")).toBeVisible();
  await viewerShot(page, "empty");
});

test("viewer can atomically duplicate cards and move the copy", async ({
  page,
}) => {
  const state = await setup(page);
  viewerCards(state);
  await page.goto(viewerUrl);
  const actions = page
    .locator("header")
    .getByRole("button", { name: "Actions" });
  await actions.click({ timeout: 20000 });
  await page.getByRole("menuitem", { name: "Duplicate" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Sales copy");
  await viewerShot(page, "duplicate");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Duplicate" })
    .click();
  await expect(page.getByRole("heading", { name: "Sales copy" })).toBeVisible();
  const payload = state.logs.at(-1)! as {
    cards: CardIn[];
    filters: unknown;
    refresh_interval: number;
  };
  expect(payload.cards).toHaveLength(3);
  expect(payload.cards[0].id).toBeUndefined();
  expect(payload.cards[0].filter_mappings).toEqual(
    state.dashboard.cards[0].filter_mappings,
  );
  expect(payload.filters).toEqual(state.dashboard.filters);
  expect(state.dashboard.name).toBe("Sales dashboard");

  await page.goto(viewerUrl);
  await actions.click();
  await page.getByRole("menuitem", { name: "Edit metadata or move" }).click();
  await page
    .getByRole("dialog")
    .getByRole("combobox", { name: "Collection" })
    .selectOption(archive);
  await viewerShot(page, "move");
  await button(page, "Apply").click();
  await expect(
    page.getByRole("main").getByRole("link", { name: "Archive" }),
  ).toBeVisible();
  expect(state.logs.at(-1)).toEqual({
    name: "Sales dashboard",
    description: null,
    collection_id: archive,
  });
});

test("viewer auto-refresh is local and stops on navigation or terminal denial", async ({
  page,
}) => {
  const state = await setup(page);
  viewerCards(state);
  await page.clock.install();
  await page.goto(viewerUrl);
  await expect(page.getByRole("table")).toHaveCount(2, { timeout: 20000 });
  await page
    .getByRole("combobox", { name: "Session auto-refresh" })
    .selectOption("1");
  await viewerShot(page, "auto-refresh");
  await page.clock.fastForward(61000);
  await expect.poll(() => state.runs.length).toBe(4);
  await expect(button(page, "Refresh")).toBeEnabled();
  state.resultStatus = 403;
  await page.clock.fastForward(61000);
  await expect(page.getByRole("table")).toHaveCount(0);
  await expect.poll(() => state.runs.length).toBe(6);
  await viewerShot(page, "card-permission-denied");
  await page.clock.fastForward(61000);
  await page
    .getByRole("main")
    .getByRole("link", { name: "Dashboards" })
    .click();
  await expect(page).toHaveURL(/\/dashboards$/);
  await page.clock.fastForward(61000);
  expect(state.runs).toHaveLength(6);
  expect(state.logs).toEqual([]);
});

test("viewer cards remain independent when one query fails", async ({
  page,
}) => {
  const state = await setup(page);
  viewerCards(state);
  state.result = { ...run, truncated: true };
  let locked = true;
  await page.route(
    "**/dashboards/" + id + "/cards/" + cardId + "/results",
    async (route) => {
      if (locked)
        return route.fulfill({
          status: 503,
          json: { error: { message: "Query failed" } },
        });
      return route.fulfill({ json: { ...run, rows: [], row_count: 0 } });
    },
  );
  await page.goto(viewerUrl);
  const mapped = page.locator('[data-dashboard-card="' + cardId + '"]');
  await expect(mapped.getByRole("alert")).toBeVisible({ timeout: 20000 });
  await expect(
    page
      .locator('[data-dashboard-card="' + uuid(41) + '"]')
      .getByText("Results were truncated."),
  ).toBeVisible();
  await viewerShot(page, "partial-error-truncated");
  locked = false;
  await mapped.getByRole("button", { name: "Retry" }).click();
  await expect(mapped.getByText("No rows returned")).toBeVisible();
  await viewerShot(page, "empty-result");
});

test("viewer chart engine loads only when a chart is present", async ({
  page,
}) => {
  const state = await setup(page, "admin", "uz");
  viewerCards(state);
  const scripts = new Set<string>();
  page.on("request", (request) => {
    if (request.resourceType() === "script")
      scripts.add(new URL(request.url()).pathname);
  });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/dashboards");
  await expect(page.getByRole("table")).toBeVisible({ timeout: 20000 });
  await viewerShot(page, "list-dark-uz");
  await page.goto(viewerUrl);
  await expect(page.getByRole("table")).toHaveCount(2, { timeout: 20000 });
  expect(
    [...scripts].filter((path) =>
      /echarts|monaco|dashboard-builder.*(?:workspace|legacy)/i.test(path),
    ),
  ).toEqual([]);
  const resultColumns = [
    { name: "region", type: "category" } as const,
    ...run.columns,
  ];
  state.result = { ...run, columns: resultColumns, rows: [["East", 42]] };
  state.dashboard.cards[0].question = {
    ...question,
    viz_type: "bar",
    viz_settings: {
      version: 1,
      variant: "vertical",
      mapping: { x: { name: "region" }, measures: [{ name: "amount" }] },
    },
  };
  state.dashboard.cards[1].question = {
    ...question,
    viz_type: "kpi",
    viz_settings: {
      version: 1,
      variant: "kpi",
      mapping: { measures: [{ name: "amount" }] },
    },
  };
  await page.reload();
  await expect(page.locator("main canvas")).toBeVisible({ timeout: 20000 });
  await expect(page.locator("main output")).toHaveText(/42/);
  await viewerShot(page, "viewer-dark-uz-chart-kpi");
  expect([...scripts].some((path) => /echarts/i.test(path))).toBe(true);
  expect([...scripts].some((path) => /monaco/i.test(path))).toBe(false);
});

test("an older filtered response cannot replace a newer result", async ({
  page,
}) => {
  const state = await setup(page);
  viewerCards(state);
  let oldRequested = false;
  let release = () => {};
  const paused = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(
    "**/dashboards/" + id + "/cards/" + cardId + "/results",
    async (route) => {
      const amount = route.request().postDataJSON().filters?.amount?.value;
      if (amount === 10) {
        oldRequested = true;
        await paused;
      }
      await route
        .fulfill({ json: { ...run, rows: [[amount ?? 42]] } })
        .catch((error: unknown) => {
          if (amount !== 10) throw error;
        });
    },
  );
  await page.goto(viewerUrl);
  const mapped = page.locator('[data-dashboard-card="' + cardId + '"]');
  await expect(mapped.getByText("42.00", { exact: true })).toBeVisible({
    timeout: 20000,
  });
  try {
    await page.getByRole("button", { name: /^Amount/ }).click();
    await page.getByLabel("From", { exact: true }).fill("10");
    await button(page, "Apply").click();
    await expect.poll(() => oldRequested).toBe(true);
    await expect(mapped.getByText("Previous result")).toBeVisible();
    await viewerShot(page, "previous-result");
    await page.getByRole("button", { name: /^Amount/ }).click();
    await page.getByLabel("From", { exact: true }).fill("20");
    await button(page, "Apply").click();
    await expect(mapped.getByText("20.00", { exact: true })).toBeVisible();
  } finally {
    release();
  }
  await expect(mapped.getByText("10.00", { exact: true })).toHaveCount(0);
  await expect(mapped.getByText("20.00", { exact: true })).toBeVisible();
});

test("viewer renders and expands a pivot without requesting a second result", async ({
  page,
}) => {
  const state = await setup(page, "viewer", "en");
  state.dashboard.cards = [
    {
      ...card,
      question: {
        ...question,
        viz_type: "pivot",
        viz_settings: {
          version: 1,
          variant: "pivot",
          mapping: {
            x: { name: "region" },
            pivotColumn: { name: "quarter" },
            measures: [{ name: "amount" }],
          },
        },
      },
    },
  ];
  state.result = {
    ...run,
    columns: [
      { name: "region", type: "category" },
      { name: "quarter", type: "category" },
      ...run.columns,
    ],
    rows: [
      ["East", "Q1", -12],
      ["East", "Q2", 0],
    ],
    row_count: 2,
  };
  await page.goto(viewerUrl);
  await expect(
    page.getByRole("table").getByText("Q2", { exact: true }),
  ).toBeVisible({ timeout: 20000 });
  await button(page, "Expand card").click();
  await expect(
    page
      .getByRole("dialog")
      .getByRole("table")
      .getByText("Q2", { exact: true }),
  ).toBeVisible();
  await viewerShot(page, "expanded-pivot");
  expect(state.runs).toHaveLength(1);
  expect(state.logs).toEqual([]);
  state.detailStatus = 404;
  await page.reload();
  await expect(page.getByRole("main").getByRole("alert")).toBeVisible({
    timeout: 20000,
  });
  await expect(page.getByRole("table")).toHaveCount(0);
  await viewerShot(page, "dashboard-unavailable");
});
