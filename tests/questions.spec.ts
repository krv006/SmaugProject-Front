import { expect, test, type Page } from "@playwright/test";
import { user } from "../src/test-user";
import type { QuestionOut, RunOut, Role } from "../src/shared/api";

test.use({ viewport: { width: 1440, height: 900 } });

const id = "12345678-1234-1234-1234-123456789abc";
const instant = "2026-12-12T08:00:00Z";
const item: QuestionOut = {
  id,
  name: "Regional revenue",
  description: "Monthly totals",
  mode: "sql",
  sql: "select 120 as amount",
  query_spec: null,
  data_source_id: "sales",
  collection_id: "reports",
  viz_type: "table",
  viz_settings: {},
  cache_ttl: null,
  created_by: user.id,
  created_at: instant,
  updated_at: instant,
  can_edit: true,
  result_columns: [{ name: "amount", type: "number" }],
};
const result: RunOut = {
  execution_id: id,
  columns: item.result_columns,
  rows: [[120]],
  row_count: 1,
  truncated: true,
  duration_ms: 48,
  cached: true,
  sql: null,
  suggested_viz: "table",
};
async function setup(page: Page, role: Role = "admin") {
  const state = {
    locale: "en",
    result,
    items: [role === "viewer" ? { ...item, can_edit: false, sql: null } : item],
    listStatus: 200,
    detailStatus: 200,
    resultStatus: 200,
    deleteStatus: 204,
    calls: [] as boolean[],
    exports: [] as string[],
  };
  await page.route("**/api/v1/**", async (route) => {
    const path = new URL(route.request().url()).pathname.slice(8);
    const method = route.request().method();
    if (path === "setup/status")
      return route.fulfill({ json: { needs_setup: false } });
    if (path === "me")
      return route.fulfill({ json: { ...user, role, locale: state.locale } });
    if (path === "collections")
      return route.fulfill({
        json: [
          {
            id: "reports",
            name: "Reports",
            parent_id: null,
            level: "edit",
            is_personal: false,
          },
          {
            id: "other",
            name: "Other",
            parent_id: "reports",
            level: "edit",
            is_personal: false,
          },
        ],
      });
    if (path === "data-sources")
      return route.fulfill({
        json: [{ id: "sales", name: "Sales", access_level: "sql" }],
      });
    if (path === "questions" && method === "POST") {
      const saved = {
        ...item,
        ...route.request().postDataJSON(),
        id: id.replace(/c$/, "d"),
      };
      state.items.push(saved);
      return route.fulfill({ status: 201, json: saved });
    }
    if (path === "questions")
      return route.fulfill({ status: state.listStatus, json: state.items });
    if (path === "questions/" + id + "/results") {
      state.calls.push(route.request().postDataJSON().use_cache);
      return route.fulfill({
        status: state.resultStatus,
        json:
          state.resultStatus === 200
            ? state.result
            : { error: { code: "QUERY_TIMEOUT", message: "timeout" } },
      });
    }
    if (path === "questions/" + id + "/export") {
      const format =
        new URL(route.request().url()).searchParams.get("format") ?? "";
      state.exports.push(format);
      return route.fulfill({ body: "amount\n120\n", contentType: "text/csv" });
    }
    if (path.endsWith("/results")) return route.fulfill({ json: result });
    if (path.startsWith("questions/")) {
      const saved = state.items.find((x) => path === "questions/" + x.id);
      if (method === "DELETE") {
        if (state.deleteStatus === 204) {
          state.items = [];
          return route.fulfill({ status: 204 });
        }
        return route.fulfill({
          status: state.deleteStatus,
          json: { error: { message: "Conflict" } },
        });
      }
      if (method === "PATCH" && saved) {
        const updated = { ...saved, ...route.request().postDataJSON() };
        state.items = state.items.map((value) =>
          value.id === updated.id ? updated : value,
        );
        return route.fulfill({ json: updated });
      }
      return route.fulfill({
        status: saved ? state.detailStatus : 404,
        json: saved ?? {},
      });
    }
    return route.fulfill({ json: [] });
  });
  return state;
}
const shot = (page: Page, name: string) =>
  page.screenshot({
    path: "test-results/questions/" + name + ".png",
    animations: "disabled",
  });
const actions = (page: Page) =>
  page.getByRole("main").getByRole("button", { name: "Question actions" });
test("list search, filters, and create options", async ({ page }) => {
  await setup(page);
  await page.goto("/questions");
  await expect(page.getByRole("link", { name: item.name })).toBeVisible();
  await shot(page, "list");
  await page
    .getByRole("main")
    .getByRole("button", { name: "New question", exact: true })
    .click();
  await expect(
    page.getByRole("menuitem", { name: "Visual Question" }),
  ).toHaveAttribute("href", "/questions/new");
  await expect(
    page.getByRole("menuitem", { name: "SQL Question" }),
  ).toHaveAttribute("href", "/questions/sql");
  await shot(page, "new");
  await page.keyboard.press("Escape");
  await page
    .getByRole("searchbox", { name: "Search questions" })
    .fill("missing");
  await expect(page.getByText("No questions match your search")).toBeVisible();
  await shot(page, "no-results");
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(
    page.getByRole("searchbox", { name: "Search questions" }),
  ).toHaveValue("");
  await page.getByLabel("Type", { exact: true }).selectOption("builder");
  await expect(
    page.getByText("No questions match these filters"),
  ).toBeVisible();
});

test("saved results refresh and recover without exposing SQL", async ({
  page,
}) => {
  const state = await setup(page, "viewer");
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/questions/" + id);
  await expect(page.getByRole("heading", { name: item.name })).toBeVisible();
  await expect(page.getByText("120.00", { exact: true })).toBeVisible();
  await expect(page.getByText("Cached", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Edit question" })).toHaveCount(
    0,
  );
  await shot(page, "viewer-table");
  state.resultStatus = 500;
  await page.getByRole("button", { name: "Run again" }).click();
  await expect(page.getByText("Showing the previous result.")).toBeVisible();
  await shot(page, "refresh-failure");
  state.resultStatus = 200;
  await page.getByRole("button", { name: "Run again" }).click();
  await expect(page.getByText("Showing the previous result.")).toHaveCount(0);
  expect(state.calls).toEqual([true, false, false]);
});

test("metadata, move and delete keep results and handle failure", async ({
  page,
}) => {
  const state = await setup(page);
  await page.goto("/questions/" + id);
  await expect(page.getByText("120.00", { exact: true })).toBeVisible();
  await actions(page).click();
  await page.getByRole("menuitem", { name: "Edit details" }).click();
  await shot(page, "metadata");
  await page.getByRole("dialog").getByLabel("Name").fill("Updated revenue");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Updated revenue" }),
  ).toBeVisible();
  expect(state.calls).toEqual([true]);
  await actions(page).click();
  await page.getByRole("menuitem", { name: "Move to collection" }).click();
  await page
    .getByRole("dialog")
    .getByLabel("Collection", { exact: true })
    .selectOption("other");
  await shot(page, "move");
  await page.getByRole("button", { name: "Move to collection" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  expect(state.items[0].collection_id).toBe("other");
  await actions(page).click();
  await page.getByRole("menuitem", { name: "Delete question" }).click();
  await expect(page.getByRole("button", { name: "Cancel" })).toBeFocused();
  state.deleteStatus = 409;
  await page
    .getByRole("button", { name: "Delete question", exact: true })
    .click();
  await expect(page.getByRole("dialog").getByRole("alert")).toBeVisible();
  await shot(page, "delete-failure");
  state.deleteStatus = 204;
  await page
    .getByRole("button", { name: "Delete question", exact: true })
    .click();
  await expect(page).toHaveURL(/\/questions$/);
  await expect(page.getByText("No saved questions available")).toBeVisible();
});

test("duplicate and unavailable route", async ({ page }) => {
  const state = await setup(page);
  await page.goto("/questions");
  await actions(page).click();
  await page.getByRole("menuitem", { name: "Duplicate" }).click();
  await page.getByRole("dialog").getByLabel("Name").fill("Revenue copy");
  await shot(page, "duplicate");
  await page.getByRole("button", { name: "Duplicate", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Revenue copy" }),
  ).toBeVisible();
  expect(state.items.map((x) => x.name)).toEqual([item.name, "Revenue copy"]);
  await page.goto("/questions/invalid-id");
  await expect(
    page.getByRole("heading", { name: "Question unavailable" }),
  ).toBeVisible();
  await shot(page, "not-found");
});

test("list failure is distinct from empty", async ({ page }) => {
  const state = await setup(page);
  state.items = [];
  state.listStatus = 500;
  await page.goto("/questions");
  await expect(
    page.getByRole("main").getByRole("button", { name: "Retry" }),
  ).toBeVisible();
  await shot(page, "list-error");
  state.listStatus = 200;
  await page.getByRole("main").getByRole("button", { name: "Retry" }).click();
  await expect(page.getByText("No saved questions available")).toBeVisible();
  await shot(page, "empty");
});

test("saved chart on dark theme", async ({ page }) => {
  const state = await setup(page);
  state.items = [
    {
      ...item,
      mode: "builder",
      sql: null,
      query_spec: { source: { table_id: "orders" } },
      viz_type: "bar",
      viz_settings: {
        version: 1,
        variant: "horizontal",
        mapping: { x: { name: "region" }, measures: [{ name: "amount" }] },
      },
    },
  ];
  state.result = {
    ...result,
    columns: [{ name: "region", type: "category" }, ...result.columns],
    rows: [
      ["Central", 120],
      ["East", 50],
    ],
    row_count: 2,
  };
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/questions/" + id);
  await expect(page.getByRole("heading", { name: item.name })).toBeVisible();
  await expect(page.locator("main canvas")).toBeVisible();
  await shot(page, "chart-dark");
});

test("KPI and pivot restore saved presentation and can switch to the result table", async ({
  page,
}) => {
  const state = await setup(page);
  state.items = [
    {
      ...item,
      viz_type: "kpi",
      viz_settings: {
        version: 1,
        variant: "kpi",
        mapping: { measures: [{ name: "amount" }] },
      },
    },
  ];
  await page.goto("/questions/" + id);
  await expect(page.locator("main output")).toHaveText("120.00");
  await expect(page.locator("main canvas")).toHaveCount(0);
  await shot(page, "kpi");
  await page.getByRole("button", { name: "Table", exact: true }).click();
  await expect(page.getByRole("main").getByRole("table")).toBeVisible();
  state.items = [
    {
      ...item,
      viz_type: "pivot",
      viz_settings: {
        version: 1,
        variant: "pivot",
        mapping: {
          x: { name: "region" },
          pivotColumn: { name: "year" },
          measures: [{ name: "amount" }],
        },
      },
    },
  ];
  state.result = {
    ...result,
    columns: [
      { name: "region", type: "category" },
      { name: "year", type: "category" },
      ...result.columns,
    ],
    rows: [["Central", "2026", 120]],
  };
  await page.reload();
  await expect(page.getByRole("main").getByRole("table")).toContainText(
    "Central",
  );
  await expect(page.locator("main canvas")).toHaveCount(0);
  await shot(page, "pivot");
});

for (const [locale, search] of [
  ["uz", "Savollarni qidirish"],
  ["ru", "Поиск вопросов"],
]) {
  test("localized dark list at 1280 " + locale, async ({ page }) => {
    const state = await setup(page);
    state.locale = locale;
    await page.emulateMedia({ colorScheme: "dark" });
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/questions");
    await expect(page.getByRole("searchbox", { name: search })).toBeVisible();
    await expect(page.getByRole("link", { name: item.name })).toBeVisible();
    expect(
      await page
        .getByRole("main")
        .evaluate((main) => main.scrollWidth <= main.clientWidth),
    ).toBe(true);
    await shot(page, "list-dark-" + locale);
  });
}

test("direct permission errors do not execute analytical results", async ({
  page,
}) => {
  const state = await setup(page, "viewer");
  state.detailStatus = 403;
  await page.goto("/questions/" + id);
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Access denied.",
  );
  await expect(page.getByText(item.name)).toHaveCount(0);
  expect(state.calls).toEqual([]);
  await shot(page, "forbidden");
});

test("export delegates to saved result export endpoint", async ({ page }) => {
  const state = await setup(page, "viewer");
  await page.goto("/questions/" + id);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "CSV", exact: true }).click();
  expect((await download).suggestedFilename()).toBe("Regional revenue.csv");
  expect(state.exports).toEqual(["csv"]);
});
