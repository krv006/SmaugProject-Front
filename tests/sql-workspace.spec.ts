import { expect, test, type Page } from "@playwright/test";
import type {
  ColumnOut,
  DataSourceOut,
  Locale,
  QuestionOut,
  Role,
  RunOut,
  RunRequest,
} from "../src/shared/api";
import { user } from "../src/test-user";

test.describe.configure({ mode: "parallel", timeout: 60000 });
test.use({
  viewport: { width: 1440, height: 900 },
  colorScheme: "light",
  reducedMotion: "reduce",
});
const stamp = "2026-12-14T08:00:00Z";
const source: DataSourceOut = {
  id: "sales",
  name: "Sales database",
  engine: "postgres",
  host: null,
  port: null,
  database: null,
  username: null,
  has_password: false,
  options: {},
  sync_status: "ok",
  sync_error: null,
  last_synced_at: stamp,
  last_scanned_at: null,
  created_at: stamp,
  updated_at: stamp,
  access_level: "sql",
};
const columns: ColumnOut[] = [
  {
    id: "id",
    name: "id",
    db_type: "bigint",
    semantic_type: "id",
    is_pk: true,
    fk_column_id: null,
    position: 1,
    stats: {},
  },
  {
    id: "total",
    name: "net_total",
    db_type: "numeric",
    semantic_type: "number",
    is_pk: false,
    fk_column_id: null,
    position: 2,
    stats: {},
  },
  {
    id: "active",
    name: "active",
    db_type: "bool",
    semantic_type: "boolean",
    is_pk: false,
    fk_column_id: null,
    position: 3,
    stats: {},
  },
  {
    id: "note",
    name: "note",
    db_type: "text",
    semantic_type: "string",
    is_pk: false,
    fk_column_id: null,
    position: 4,
    stats: {},
  },
];
const existing: QuestionOut = {
  id: "q1",
  name: "Daily sales",
  mode: "sql",
  sql: "SELECT net_total FROM public.orders",
  data_source_id: "sales",
  collection_id: "edit",
  description: "Daily amounts",
  query_spec: null,
  result_columns: columns.map((c) => ({ name: c.name, type: c.semantic_type })),
  viz_type: "table",
  viz_settings: {},
  cache_ttl: 120,
  created_by: user.id,
  created_at: stamp,
  updated_at: stamp,
  can_edit: true,
};
const initial = "/questions/sql?source=sales";
const ready = { timeout: 20000 };
const shot = (page: Page, name: string) =>
  page.screenshot({
    path: "test-results/sql-workspace/" + name + ".png",
    animations: "disabled",
  });
const input = (page: Page) =>
  page.locator(".monaco-editor").getByRole("textbox").first();
const toolbar = (page: Page) => page.locator("main > header");
const run = (page: Page) =>
  toolbar(page)
    .getByRole("button", { name: /^Run query/ })
    .click();
const lines = (page: Page) => page.locator(".monaco-editor .view-lines");
async function typeSql(page: Page, text: string) {
  await input(page).focus();
  await page.keyboard.press("Control+a");
  await page.keyboard.insertText(text);
}

async function prepare(
  page: Page,
  role: Role = "admin",
  locale: Locale = "en",
  blocked = false,
) {
  const state = {
    calls: [] as string[],
    bytes: [] as RunRequest[],
    saved: [] as Record<string, unknown>[],
    rows: 1,
    wide: false,
    outcome: "success",
    cancellation: 0,
    wait: Promise.resolve(),
    schemaWait: Promise.resolve(),
  };
  await page.route("**/api/v1/**", async (route) => {
    const path = new URL(route.request().url()).pathname.slice(8);
    const method = route.request().method();
    state.calls.push(method + " " + path);
    const send = (json: unknown, status = 200) =>
      route.fulfill({
        json,
        status,
        headers: { "x-request-id": "sql-fixture" },
      });
    const fail = (code: string, status: number, details = {}) =>
      send({ error: { code, message: code, details } }, status);
    if (path === "setup/status") return send({ needs_setup: false });
    if (path === "me") return send({ ...user, role, locale });
    if (path === "data-sources")
      return send([
        { ...source, access_level: blocked ? "query_builder" : "sql" },
        {
          ...source,
          id: "mysql",
          name: "Archive database",
          engine: "mysql",
          access_level: blocked ? "query_builder" : "sql",
        },
      ]);
    if (path === "collections")
      return send([
        {
          id: "edit",
          name: "Sales reports",
          parent_id: null,
          is_personal: false,
          owner_id: null,
          level: "edit",
          created_at: stamp,
        },
        {
          id: "view",
          name: "Read only",
          parent_id: null,
          is_personal: false,
          owner_id: null,
          level: "view",
          created_at: stamp,
        },
      ]);
    if (path === "data-sources/sales/schema") {
      await state.schemaWait;
      return send({
        data_source_id: "sales",
        sync_status: "ok",
        last_synced_at: stamp,
        schemas: [
          {
            name: "public",
            tables: [
              {
                id: "orders",
                name: "orders",
                schema_name: "public",
                type: "table",
                row_estimate: 10000,
                columns,
              },
            ],
          },
          {
            name: "analytics",
            tables: [
              {
                id: "monthly",
                name: "monthly_sales",
                schema_name: "analytics",
                type: "view",
                row_estimate: null,
                columns,
              },
            ],
          },
        ],
      });
    }
    if (path === "data-sources/mysql/schema")
      return send({
        data_source_id: "mysql",
        sync_status: "ok",
        last_synced_at: stamp,
        schemas: [
          {
            name: "archive",
            tables: [
              {
                id: "customers",
                name: "customers",
                schema_name: "archive",
                type: "table",
                row_estimate: null,
                columns: [
                  { ...columns[0], id: "customer", name: "customer_code" },
                ],
              },
            ],
          },
        ],
      });
    if (path === "tables/orders/preview")
      return send({ table_id: "orders", columns, rows: [[1, 0, false, ""]] });
    if (path === "query/history")
      return send([
        {
          id: "past",
          mode: "sql",
          data_source_id: "sales",
          question_id: null,
          sql_text: "SELECT 41",
          query_spec: null,
          status: "success",
          duration_ms: 12,
          row_count: 1,
          error: null,
          started_at: stamp,
        },
        {
          id: "hidden",
          mode: "sql",
          data_source_id: "secret",
          question_id: null,
          sql_text: "SECRET_HISTORICAL_QUERY",
          query_spec: null,
          status: "failed",
          duration_ms: null,
          row_count: null,
          error: "secret error",
          started_at: stamp,
        },
      ]);
    if (path === "query/compile")
      return send({ sql: "SELECT net_total FROM public.orders" });
    if (path === "questions/q1" && method === "GET") return send(existing);
    if (path === "questions" && method === "GET") return send([existing]);
    if (path === "questions" || path === "questions/q1") {
      const payload = route.request().postDataJSON();
      state.saved.push(payload);
      return send(
        {
          ...existing,
          ...payload,
          id: method === "PATCH" ? existing.id : "new",
          data_source_id: payload.data_source_id ?? existing.data_source_id,
        },
        method === "PATCH" ? 200 : 201,
      );
    }
    if (path.endsWith("/cancel")) {
      state.cancellation++;
      return state.cancellation === 1
        ? fail("NOT_FOUND", 404)
        : send(
            { execution_id: path.split("/")[1], status: "cancel_requested" },
            202,
          );
    }
    if (path === "query/run") {
      const payload: RunRequest = route.request().postDataJSON();
      state.bytes.push(payload);
      await state.wait;
      if (state.outcome === "cancelled")
        return fail("QUERY_FAILED", 400, { reason: "cancelled" });
      if (state.outcome === "timeout")
        return fail("QUERY_TIMEOUT", 400, { reason: "timeout" });
      if (state.outcome === "readonly") return fail("QUERY_NOT_ALLOWED", 400);
      const dynamic = state.wide
        ? [
            ...existing.result_columns,
            ...Array.from({ length: 18 }, (_, i) => ({
              name: "wide_result_identifier_" + i,
              type: "string" as const,
            })),
          ]
        : existing.result_columns;
      const response: RunOut = {
        execution_id: payload.execution_id!,
        row_count: state.rows,
        truncated: state.wide,
        cached: true,
        duration_ms: 40,
        sql: payload.sql ?? null,
        suggested_viz: "table",
        columns: dynamic,
        rows: Array.from({ length: state.rows }, (_, index) => [
          index,
          0,
          false,
          index ? null : "",
          ...Array(dynamic.length - 4).fill("value"),
        ]),
      };
      return send(response);
    }
    return send([]);
  });
  return state;
}

test("initial SQL workspace, authorized sources, schema insertion and autocomplete", async ({
  page,
}) => {
  await prepare(page);
  await page.goto("/questions/sql");
  await expect(input(page)).toBeAttached(ready);
  const localWorker = page.waitForEvent("worker", {
    predicate: (worker) => worker.url().includes("editor.worker"),
  });
  await page.evaluate(() => {
    const browser = globalThis as typeof globalThis & {
      MonacoEnvironment: { getWorker: () => Worker };
    };
    const worker = browser.MonacoEnvironment.getWorker();
    window.addEventListener("pagehide", () => worker.terminate(), {
      once: true,
    });
  });
  expect(new URL((await localWorker).url()).origin).toBe(
    new URL(page.url()).origin,
  );
  await expect(
    toolbar(page).getByRole("button", { name: /^Run query/ }),
  ).toBeDisabled();
  await shot(page, "sql-01-initial");
  await page
    .getByRole("button", { name: "Choose data source", exact: true })
    .click();
  await page.getByLabel("Search sources").fill("Sales");
  await expect(
    page.getByRole("button", { name: /Sales database PostgreSQL/ }),
  ).toBeVisible(ready);
  await shot(page, "sql-03-source-picker");
  await page.getByRole("button", { name: /Sales database PostgreSQL/ }).click();
  await expect(
    page.getByRole("link", { name: "Questions", exact: true }).first(),
  ).toHaveAttribute("aria-current", "page");
  const browser = page.getByRole("complementary", { name: "Schema browser" });
  await browser.getByLabel(/Search schemas/).fill("net_total");
  await expect(browser.getByRole("button", { name: /net_total/ })).toHaveCount(
    2,
    ready,
  );
  await browser.getByLabel(/Search schemas/).clear();
  await typeSql(page, "SELECT * FROM ");
  await browser
    .getByRole("button", { name: "orders Table", exact: true })
    .click();
  await expect(lines(page)).toContainText(/"public"\."orders"/);
  await browser
    .getByRole("button", { name: "Columns orders", exact: true })
    .click();
  await shot(page, "sql-04-schema-browser");
  await typeSql(page, "SELECT net");
  await page.keyboard.press("Control+Space");
  await expect(
    page
      .locator(".suggest-widget")
      .getByText("net_total", { exact: true })
      .first(),
  ).toBeVisible(ready);
  await shot(page, "sql-05-autocomplete");
  await page.keyboard.press("Enter");
  await expect(lines(page)).toContainText(/"orders"\."net_total"/);
  await page.getByRole("button", { name: "Expand editor" }).click();
  await expect(
    page.getByRole("button", { name: "Show schema browser" }),
  ).toBeVisible(ready);
  await page.getByRole("button", { name: "Find", exact: true }).click();
  await expect(page.locator(".find-widget")).toBeVisible(ready);
  await shot(page, "sql-06-focus-find");
  await page.keyboard.press("Escape");
  const divider = page.getByRole("separator", {
    name: "Resize editor and results",
  });
  await divider.focus();
  await divider.press("ArrowUp");
  await expect(input(page)).toBeAttached();
  await shot(page, "sql-06-resized");
});

test("SQL runs the selection exactly and requires full SQL before saving", async ({
  page,
}) => {
  const api = await prepare(page);
  await page.goto(
    initial + (initial.includes("?") ? "&" : "?") + "collection=edit",
  );
  await typeSql(page, "SELECT 1;\nSELECT 2");
  await page.keyboard.press("Home");
  await page.keyboard.press("Shift+End");
  await expect(
    toolbar(page).getByRole("button", { name: /^Run selection/ }),
  ).toBeVisible(ready);
  await shot(page, "sql-07-selection");
  await page.keyboard.press("Control+Enter");
  await expect
    .poll(() => api.bytes[0])
    .toMatchObject({ sql: "SELECT 2", mode: "sql", data_source_id: "sales" });
  await expect(page.getByText("Selection output", { exact: true })).toBeVisible(
    ready,
  );
  await expect(
    toolbar(page).getByRole("button", { name: "Save question", exact: true }),
  ).toBeDisabled();
  await shot(page, "sql-07-selection-results");
  await page.getByRole("button", { name: "Visualize", exact: true }).click();
  await expect(
    page.getByText("SQL selection result. Run the full query before saving."),
  ).toBeVisible(ready);
  await page
    .getByRole("button", { name: "Choose visualization", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "KPI", exact: true })
    .click();
  await page.getByRole("button", { name: "Display", exact: true }).click();
  await page.getByLabel("Chart title").fill("Selection-only KPI");
  await page.screenshot({
    path: "test-results/visualization/viz-sql-selection.png",
  });
  await expect(
    toolbar(page).getByRole("button", { name: "Save question", exact: true }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Query", exact: true }).click();
  await typeSql(page, "SELECT ';' AS example");
  await expect(
    page.getByText(/Results belong to an earlier query/),
  ).toBeVisible(ready);
  await shot(page, "sql-12-outdated");
  await run(page);
  await expect.poll(() => api.bytes[1]?.sql).toBe("SELECT ';' AS example");
  await expect(
    page.getByText("Full query output", { exact: true }),
  ).toBeVisible(ready);
  await page.getByRole("button", { name: "Visualize", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Selection-only KPI" }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Choose visualization", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "KPI", exact: true })
    .click();
  await page.getByRole("button", { name: "Display", exact: true }).click();
  await page.getByLabel("Chart title").fill("Full query KPI");
  await page.screenshot({
    path: "test-results/visualization/viz-sql-full.png",
  });
  await toolbar(page)
    .getByRole("button", { name: "Save question", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Question name").fill("Saved SQL");
  await expect(dialog.getByRole("option", { name: "Read only" })).toHaveCount(
    0,
  );
  await expect(dialog.getByLabel("Destination collection")).toHaveValue("edit");
  await shot(page, "sql-17-save");
  await dialog
    .getByRole("button", { name: "Save question", exact: true })
    .click();
  await expect
    .poll(() => api.saved[0])
    .toMatchObject({
      mode: "sql",
      sql: "SELECT ';' AS example",
      viz_type: "kpi",
      viz_settings: {
        version: 1,
        variant: "kpi",
        display: { title: "Full query KPI" },
      },
      collection_id: "edit",
      data_source_id: "sales",
    });
});

test("synchronous execution, bounded cancellation registration race and terminal response", async ({
  page,
}) => {
  const api = await prepare(page);
  let release!: () => void;
  api.wait = new Promise<void>((resolve) => {
    release = resolve;
  });
  api.outcome = "cancelled";
  await page.goto(initial);
  await typeSql(page, "SELECT 1");
  await input(page).press("Control+Enter");
  await expect(page.getByRole("button", { name: "Cancel query" })).toBeVisible(
    ready,
  );
  await input(page).press("Control+Enter");
  expect(api.bytes).toHaveLength(1);
  await shot(page, "sql-08-running");
  await page.getByRole("button", { name: "Cancel query" }).click();
  await expect(page.getByText(/Cancellation accepted/)).toBeVisible(ready);
  expect(api.cancellation).toBe(2);
  await shot(page, "sql-09-cancelling");
  release();
  await expect(page.getByText("Query cancelled", { exact: true })).toBeVisible(
    ready,
  );
  await shot(page, "sql-09-cancelled");
});

test("SQL failure feedback and virtualized cached, empty and truncated results", async ({
  page,
}) => {
  const api = await prepare(page);
  await page.goto(initial);
  await typeSql(page, "SELECT 1");
  await run(page);
  await expect(
    page.getByText("Full query output", { exact: true }),
  ).toBeVisible(ready);
  await shot(page, "sql-02-populated");
  await shot(page, "sql-10-results");
  api.outcome = "timeout";
  await run(page);
  await expect(page.getByText(/Query timed out/)).toBeVisible(ready);
  await shot(page, "sql-13-timeout");
  api.outcome = "readonly";
  await typeSql(page, "UPDATE test SET id = 1");
  await run(page);
  await expect(
    page.getByText("QUERY_NOT_ALLOWED", { exact: true }),
  ).toBeVisible(ready);
  await shot(page, "sql-14-readonly");
  api.outcome = "success";
  api.rows = 0;
  await typeSql(page, "SELECT 1 WHERE 1 = 0");
  await run(page);
  await expect(page.getByText("No rows matched your query")).toBeVisible(ready);
  await shot(page, "sql-11-empty");
  api.rows = 10000;
  api.wide = true;
  await run(page);
  const table = page.getByRole("table", { name: "Results" });
  await expect(table).toHaveAttribute("aria-rowcount", "10001");
  expect(await table.getByRole("row").count()).toBeLessThan(50);
  await expect(page.getByText("Cached", { exact: true })).toBeVisible(ready);
  await expect(page.getByText(/source capped/)).toBeVisible(ready);
  const grid = page.getByRole("region", { name: "Result table" });
  expect(
    await grid.evaluate((element) => element.scrollWidth > element.clientWidth),
  ).toBe(true);
  await grid.evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  await expect(table.locator('[aria-rowindex="10001"]')).toBeVisible(ready);
  await shot(page, "sql-11-truncated");
  api.rows = 100000;
  api.wide = false;
  await run(page);
  await expect(table).toHaveAttribute("aria-rowcount", "100001");
  expect(await table.getByRole("row").count()).toBeLessThan(50);
});

test("history hides inaccessible SQL and restores only after confirmation", async ({
  page,
}) => {
  const api = await prepare(page);
  await page.goto(initial);
  await typeSql(page, "SELECT 9");
  await toolbar(page).getByRole("button", { name: "Query history" }).click();
  await expect(page.getByText("SELECT 41", { exact: true })).toBeVisible(ready);
  await expect(page.getByText("SECRET_HISTORICAL_QUERY")).toHaveCount(0);
  await shot(page, "sql-15-history");
  await page.getByRole("button", { name: "Restore SQL", exact: true }).click();
  const confirm = page.getByRole("dialog");
  await expect(confirm.getByText(/replace the current draft/)).toBeVisible(
    ready,
  );
  await confirm
    .getByRole("button", { name: "Restore SQL", exact: true })
    .click();
  await expect(lines(page)).toContainText(/SELECT\s*41/);
  expect(api.bytes).toHaveLength(0);
  await page.getByRole("link", { name: "Home", exact: true }).first().click();
  await expect(
    page.getByRole("dialog").getByText("Discard changes?"),
  ).toBeVisible(ready);
  await shot(page, "sql-17-unsaved");
});

test("authorized SQL editing and visual transfer keep the visual update separate", async ({
  page,
}) => {
  const api = await prepare(page);
  await page.goto("/questions/q1/edit");
  await expect(page.getByLabel("Question name")).toHaveValue(
    "Daily sales",
    ready,
  );
  await expect(lines(page)).toContainText(/SELECT.*net_total/);
  await toolbar(page)
    .getByRole("button", { name: "Save question", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Update question", exact: true })
    .click();
  await expect.poll(() => api.calls).toContain("PATCH questions/q1");
  expect(api.saved[0]).toMatchObject({
    mode: "sql",
    sql: existing.sql,
    cache_ttl: 120,
  });
  expect(api.saved[0]).not.toHaveProperty("data_source_id");
  await page.goto("/questions/new?source=sales&table=orders");
  await page.getByLabel("Question name").fill("Visual draft");
  await page.getByRole("button", { name: "View SQL" }).click();
  await page
    .getByRole("button", { name: "Open copy in SQL workspace" })
    .click();
  await expect(lines(page)).toContainText(/SELECT.*net_total/);
  await expect(page.getByText(/Copied from Visual Query Builder/)).toBeVisible(
    ready,
  );
  await shot(page, "sql-16-visual-transfer");
  await page.getByRole("link", { name: "Return to visual draft" }).click();
  await expect(page.getByLabel("Question name")).toHaveValue(
    "Visual draft",
    ready,
  );
});

test("rapid source switch keeps SQL and scopes metadata to the current source", async ({
  page,
}) => {
  const api = await prepare(page);
  let release!: () => void;
  api.schemaWait = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.goto(initial);
  await typeSql(page, "SELECT * FROM ");
  await page
    .getByRole("button", { name: "Choose data source", exact: true })
    .click();
  await page.getByRole("button", { name: /Archive database MySQL/ }).click();
  await page
    .getByRole("button", { name: "customers Table", exact: true })
    .click();
  release();
  await expect(lines(page)).toContainText(/SELECT.*`archive`\.`customers`/);
  await expect(
    page.getByRole("button", { name: "orders Table", exact: true }),
  ).toHaveCount(0);
  expect(api.calls).toContain("GET data-sources/mysql/schema");
});

for (const [role, blocked] of [
  ["viewer", false],
  ["analyst", true],
] as const)
  test(
    "SQL route rejects " + role + " without exposing SQL metadata",
    async ({ page }) => {
      const api = await prepare(page, role, "en", blocked);
      await page.goto(initial);
      await expect(page.getByRole("alert")).toBeVisible(ready);
      expect(api.calls.some((path) => /schema|query\//.test(path))).toBe(false);
      await shot(page, "sql-03-restricted-" + role);
    },
  );

for (const locale of ["uz", "ru"] as const)
  test("local Monaco at 1280 dark " + locale, async ({ page }) => {
    const external: string[] = [];
    page.on("request", (request) => {
      if (
        !request.url().startsWith("http://127.0.0.1:") &&
        !request.url().startsWith("data:")
      )
        external.push(request.url());
    });
    await page.setViewportSize({ width: 1280, height: 820 });
    await page.emulateMedia({ colorScheme: "dark" });
    await prepare(page, "admin", locale);
    await page.goto(initial);
    await typeSql(page, "SELECT net_total FROM public.orders");
    await expect(page.locator('[data-editor-theme="dark"]')).toBeVisible(ready);
    await input(page).press("Control+Enter");
    await expect(page.getByRole("table")).toBeVisible(ready);
    expect(external).toEqual([]);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(1280);
    await shot(page, "sql-18-dark-1280-" + locale);
  });
test("Home and Data Explorer enter the Questions SQL workspace without eager Monaco", async ({
  page,
}) => {
  const api = await prepare(page);
  const scripts: string[] = [];
  page.on("request", (request) => {
    if (request.resourceType() === "script") scripts.push(request.url());
  });
  await page.goto("/");
  await page.getByRole("button", { name: "New", exact: true }).click();
  expect(
    scripts.some((url) => /monaco-editor|sql-workspace\/editor/i.test(url)),
  ).toBe(false);
  await page.getByRole("menuitem", { name: /SQL Question/ }).click();
  await expect(input(page)).toBeAttached(ready);
  await expect(
    page.getByRole("link", { name: "Questions", exact: true }).first(),
  ).toHaveAttribute("aria-current", "page");
  await page.goto("/data?source=sales&table=orders");
  await page.getByRole("link", { name: "Open SQL", exact: true }).click();
  await expect(page).toHaveURL(/\/questions\/sql\?source=sales/);
  await expect(
    toolbar(page).getByRole("button", { name: "Choose data source" }),
  ).toContainText("Sales database");
  await expect(
    page.getByRole("button", { name: "orders Table", exact: true }),
  ).toBeVisible(ready);
  expect(
    api.calls.filter((call) => call === "GET data-sources/sales/schema"),
  ).toHaveLength(1);
});
