import { expect, test, type Page } from "@playwright/test";
import type {
  ColumnOut,
  CollectionOut,
  DataSourceOut,
  Locale,
  QuestionOut,
  Role,
  RunRequest,
  RunOut,
  TableOut,
} from "../src/shared/api";
import { user } from "../src/test-user";

test.describe.configure({ mode: "parallel", timeout: 60000 });

const ready = { timeout: 20000 };
test.use({
  viewport: { width: 1440, height: 900 },
  colorScheme: "light",
  reducedMotion: "reduce",
});

const instant = "2026-12-12T08:00:00Z";
const fields: [string, ColumnOut["semantic_type"], string][] = [
  ["amount", "number", "numeric"],
  ["city", "category", "text"],
  ["created_at", "datetime", "timestamp"],
  ["archived", "boolean", "bool"],
  ["note", "string", "text"],
];
const columns: ColumnOut[] = fields.map(
  ([name, semantic_type, db_type], position) => ({
    name,
    id: name,
    position,
    semantic_type,
    db_type,
    is_pk: false,
    fk_column_id: null,
    stats: {},
  }),
);
const source: DataSourceOut = {
  id: "sales",
  name: "Sales warehouse",
  engine: "postgres",
  host: null,
  username: null,
  database: null,
  port: null,
  has_password: false,
  access_level: "sql",
  options: {},
  created_at: instant,
  updated_at: instant,
  last_synced_at: instant,
  last_scanned_at: instant,
  sync_status: "ok",
  sync_error: null,
};
const table: TableOut = {
  id: "orders",
  name: "orders",
  schema_name: "public",
  type: "table",
  row_estimate: 10000,
  columns,
};
const saved: QuestionOut = {
  id: "daily",
  name: "Daily orders",
  description: null,
  collection_id: "editable",
  data_source_id: source.id,
  mode: "builder",
  sql: null,
  query_spec: { source: { table_id: table.id } },
  viz_type: "table",
  viz_settings: {},
  cache_ttl: null,
  result_columns: columns.map((c) => ({ name: c.name, type: c.semantic_type })),
  created_by: user.id,
  created_at: instant,
  updated_at: instant,
  can_edit: true,
};
const collections: CollectionOut[] = [
  {
    id: "editable",
    name: "Sales reports",
    parent_id: null,
    is_personal: false,
    owner_id: null,
    level: "edit",
    created_at: instant,
  },
  {
    id: "readonly",
    name: "Read only reports",
    parent_id: null,
    is_personal: false,
    owner_id: null,
    level: "view",
    created_at: instant,
  },
];
const context = "/questions/new?source=sales&table=orders";
const shot = (page: Page, name: string) =>
  page.screenshot({
    path: "test-results/query-builder/" + name + ".png",
    animations: "disabled",
  });
const step = (page: Page, id: string) => page.locator("#qb-" + id);
const add = (page: Page, id: string) =>
  step(page, id)
    .getByRole("button", { name: "Add", exact: true })
    .first()
    .click();
const run = (page: Page) =>
  page.getByRole("button", { name: "Run query", exact: true }).first().click();

async function setup(page: Page, role: Role = "admin", locale: Locale = "en") {
  const state = {
    requests: [] as string[],
    runs: [] as RunRequest[],
    saves: [] as Record<string, unknown>[],
    casts: 0,
    lateCancel: false,
    wait: Promise.resolve(),
    outcome: "success",
    size: 1,
    wide: false,
    schemaWait: Promise.resolve(),
    noSources: false,
  };
  await page.route("**/api/v1/**", async (route) => {
    const path = new URL(route.request().url()).pathname.slice(8);
    const method = route.request().method();
    state.requests.push(method + " " + path);
    const send = (json: unknown, status = 200) =>
      route.fulfill({
        json,
        status,
        headers: { "x-request-id": "qb-fixture" },
      });
    const error = (code: string, status: number, details = {}) =>
      send({ error: { code, message: code, details } }, status);
    if (path === "setup/status") return send({ needs_setup: false });
    if (path === "me") return send({ ...user, role, locale });
    const access_level = role === "analyst" ? "query_builder" : "sql";
    if (path === "data-sources")
      return send(
        state.noSources
          ? []
          : [
              { ...source, access_level },
              {
                ...source,
                id: "files",
                name: "Uploaded files",
                engine: "files",
                access_level,
              },
            ],
      );
    if (path === "collections") return send(collections);
    if (path === "data-sources/sales/schema") {
      await state.schemaWait;
      return send({
        data_source_id: "sales",
        sync_status: "ok",
        last_synced_at: instant,
        schemas: [{ name: "public", tables: [table] }],
      });
    }
    if (path === "data-sources/files/schema")
      return send({
        data_source_id: "files",
        sync_status: "ok",
        last_synced_at: instant,
        schemas: [
          {
            name: "uploads",
            tables: [
              {
                ...table,
                id: "imported",
                name: "imported_sales",
                schema_name: "uploads",
              },
            ],
          },
        ],
      });
    if (path === "tables/orders/preview")
      return send({
        table_id: table.id,
        columns,
        rows: [[0, "Toshkent", instant, false, ""]],
      });
    if (path.includes("city") && path.endsWith("values"))
      return send({ column_id: "city", values: ["Toshkent", "Samarqand", ""] });
    if (path === "questions" && method === "GET") return send([saved]);
    if (path === "questions/daily" && method === "GET") return send(saved);
    if (path === "questions" || path === "questions/daily") {
      const body = route.request().postDataJSON();
      state.saves.push(body);
      return send(
        {
          ...saved,
          ...body,
          id: method === "PATCH" ? saved.id : "new",
          name: body.name,
        },
        method === "PATCH" ? 200 : 201,
      );
    }
    if (path === "query/compile")
      return send({ sql: "SELECT amount FROM public.orders" });
    if (path.endsWith("/cancel")) {
      state.casts++;
      if (state.lateCancel) return error("CONFLICT", 409);
      return state.casts === 1
        ? error("NOT_FOUND", 404)
        : send({ execution_id: path.split("/")[1] }, 202);
    }
    if (path === "query/run") {
      const body: RunRequest = route.request().postDataJSON();
      state.runs.push(body);
      await state.wait;
      if (state.outcome === "timeout") return error("QUERY_TIMEOUT", 400);
      if (state.outcome === "cancelled")
        return error("QUERY_FAILED", 400, { reason: "cancelled" });
      if (state.outcome === "validation")
        return error("VALIDATION_ERROR", 422, {
          errors: [
            {
              loc: ["body", "query_spec", "filters", 0],
              msg: "invalid",
              type: "value_error",
            },
          ],
        });
      const cols = state.wide
        ? [
            ...saved.result_columns,
            ...Array.from({ length: 16 }, (_, i) => ({
              name: "very_wide_result_column_" + i,
              type: "string" as const,
            })),
          ]
        : saved.result_columns;
      const rows = Array.from({ length: state.size }, (_, i) => [
        i,
        "Toshkent",
        instant,
        false,
        i === 0 ? "" : null,
        ...Array(cols.length - 5).fill("value"),
      ]);
      const payload: RunOut = {
        execution_id: body.execution_id!,
        columns: cols,
        rows,
        row_count: rows.length,
        truncated: state.wide,
        duration_ms: 18,
        cached: true,
        sql: null,
        suggested_viz: "bar",
      };
      return send(payload);
    }
    return send([]);
  });
  return state;
}

test("source browser, saved question, columns and SQL handoff", async ({
  page,
}) => {
  const api = await setup(page);
  await page.goto("/questions/new");
  await expect(
    page.getByRole("heading", { name: "Select starting data" }),
  ).toBeVisible(ready);
  await expect(page.getByRole("button", { name: /public.orders/ })).toBeVisible(
    ready,
  );
  await shot(page, "qb-01-starting-data");
  await page.getByRole("button", { name: /public.orders/ }).click();
  await page.getByRole("button", { name: "Change", exact: true }).click();
  await page
    .getByRole("button", { name: "Saved Questions", exact: true })
    .click();
  await expect(page.getByRole("button", { name: "Daily orders" })).toBeVisible(
    ready,
  );
  await shot(page, "qb-02-saved-source");
  await page.getByRole("button", { name: "Daily orders" }).click();
  await expect(step(page, "source").getByText("Daily orders")).toBeVisible(
    ready,
  );
  await shot(page, "qb-03-initial");
  await page.getByRole("button", { name: "All columns" }).click();
  await page.getByRole("checkbox", { name: /amount/ }).check();
  await shot(page, "qb-04-columns");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "View SQL" }).click();
  await expect(page.getByText("SELECT amount FROM public.orders")).toBeVisible(
    ready,
  );
  await shot(page, "qb-18-sql");
  await page
    .getByRole("button", { name: "Open copy in SQL workspace" })
    .click();
  await expect(page).toHaveURL(/\/questions\/sql/);
  await page.goBack();
  await expect(page.getByRole("button", { name: "1 Columns" })).toBeVisible(
    ready,
  );
  await run(page);
  await expect
    .poll(() => api.runs[0]?.query_spec)
    .toMatchObject({ source: { question_id: "daily" }, columns: ["amount"] });
});

test("typed conditions, grouped analytical query and outdated results", async ({
  page,
}) => {
  const api = await setup(page);
  await page.goto(context);
  await expect(step(page, "source").getByText("public.orders")).toBeVisible(
    ready,
  );
  const filters = step(page, "filters");
  await add(page, "filters");
  await filters.getByLabel("Field", { exact: true }).selectOption("city");
  await shot(page, "qb-05-filter");
  await filters.getByRole("button", { name: "Cached sample values" }).click();
  await expect(filters.getByRole("button", { name: "Toshkent" })).toBeVisible(
    ready,
  );
  await shot(page, "qb-06-category");
  await filters.getByRole("button", { name: "Toshkent" }).click();
  await filters.getByRole("button", { name: "Add OR group" }).click();
  await filters
    .getByLabel("Field", { exact: true })
    .nth(1)
    .selectOption("amount");
  await filters.getByLabel("Operator").nth(1).selectOption("between");
  await filters.getByLabel("Value 1").fill("0");
  await filters.getByLabel("Value 2").fill("40");
  await filters
    .getByLabel("Field", { exact: true })
    .nth(2)
    .selectOption("created_at");
  await filters.getByLabel("Operator").nth(2).selectOption("last_days");
  await filters.getByLabel("Value", { exact: true }).last().fill("90");
  await shot(page, "qb-07-numeric-date");
  await shot(page, "qb-08-condition-group");
  await add(page, "aggregations");
  await step(page, "aggregations").getByLabel("Function").selectOption("sum");
  await step(page, "aggregations").getByLabel("Field").selectOption("amount");
  await shot(page, "qb-09-aggregation");
  await add(page, "group_by");
  await step(page, "group_by").getByLabel("Field").selectOption("created_at");
  await step(page, "group_by")
    .getByLabel("Date granularity")
    .selectOption("month");
  await step(page, "group_by").scrollIntoViewIfNeeded();
  await shot(page, "qb-10-group");
  await add(page, "order_by");
  await step(page, "order_by").getByLabel("Field").selectOption("sum_amount");
  await step(page, "order_by").getByLabel("Sort").selectOption("desc");
  await page.getByLabel("Row limit").fill("100");
  await shot(page, "qb-11-sort-limit");
  await page.setViewportSize({ width: 1440, height: 1220 });
  await page.evaluate(() =>
    document.querySelector("main")?.parentElement?.scrollTo(0, 0),
  );
  await shot(page, "qb-12-complete");
  await page.setViewportSize({ width: 1440, height: 900 });
  await run(page);
  await expect(page.getByText("Returned rows")).toBeVisible(ready);
  await expect
    .poll(() => api.runs[0]?.query_spec)
    .toMatchObject({
      source: { table_id: "orders" },
      limit: 100,
      aggregations: [{ func: "sum", column: "amount" }],
      group_by: [{ column: "created_at", step: "month" }],
      order_by: [{ by: "sum_amount", direction: "desc" }],
      filters: [
        { column: "city", value: "Toshkent" },
        {
          any_of: [
            { column: "amount", value: ["0", "40"] },
            { column: "created_at", value: 90 },
          ],
        },
      ],
    });
  await shot(page, "qb-15-results");
  await page.getByRole("button", { name: "Visualize", exact: true }).click();
  await expect(
    page.getByRole("dialog").getByText("bar", { exact: true }),
  ).toBeVisible(ready);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Edit query" }).click();
  await page.getByLabel("Row limit").fill("500");
  await expect(
    page.getByText(/Results belong to an earlier query/),
  ).toBeVisible(ready);
  await expect(
    page.getByRole("button", { name: "Save question", exact: true }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Collapse query" }).click();
  await shot(page, "qb-16-outdated");
});

test("local and server validation, timeout, empty and large wide results", async ({
  page,
}) => {
  const api = await setup(page);
  await page.goto(context);
  await page.getByLabel("Row limit").fill("10001");
  await run(page);
  await expect(
    page.getByText("Check the highlighted configuration."),
  ).toBeVisible(ready);
  expect(api.runs).toHaveLength(0);
  await shot(page, "qb-13-validation");
  await page.getByLabel("Row limit").fill("10000");
  api.outcome = "validation";
  await run(page);
  await expect(step(page, "filters").getByText(/Check the fields/)).toBeVisible(
    ready,
  );
  api.outcome = "timeout";
  await run(page);
  await expect(page.getByText(/Query timed out/)).toBeVisible(ready);
  await shot(page, "qb-17-timeout");
  api.outcome = "success";
  api.size = 0;
  await run(page);
  await expect(page.getByText("No rows matched your query")).toBeVisible(ready);
  await shot(page, "qb-16-empty");
  api.size = 10000;
  api.wide = true;
  await run(page);
  await expect(page.getByText(/source capped the returned rows/)).toBeVisible(
    ready,
  );
  const grid = page.getByRole("region", { name: "Result table", exact: true });
  await expect(grid.getByRole("table")).toHaveAttribute(
    "aria-rowcount",
    "10001",
  );
  expect(await grid.getByRole("row").count()).toBeLessThan(50);
  const size = await grid.evaluate((el) => ({
    scroll: el.scrollWidth,
    width: el.clientWidth,
  }));
  expect(size.scroll).toBeGreaterThan(size.width);
  await grid.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  await expect(grid.locator('[aria-rowindex="10001"]')).toBeVisible(ready);
  await shot(page, "qb-16-wide-truncated");
});

test("running cancellation retries registration and waits for terminal response", async ({
  page,
}) => {
  const api = await setup(page);
  let release!: () => void;
  api.wait = new Promise<void>((resolve) => {
    release = resolve;
  });
  api.outcome = "cancelled";
  await page.goto(context);
  await run(page);
  await expect(
    page.getByRole("button", { name: "Executing query" }),
  ).toBeDisabled();
  await expect.poll(() => api.runs.length).toBe(1);
  expect(api.runs[0].execution_id).toMatch(/^[\da-f-]{36}$/);
  await shot(page, "qb-14-running");
  await page.getByRole("button", { name: "Cancel query" }).click();
  await expect(page.getByText(/Cancellation accepted/)).toBeVisible(ready);
  expect(api.casts).toBe(2);
  await shot(page, "qb-14-cancelling");
  release();
  await expect(page.getByText("Query cancelled", { exact: true })).toBeVisible(
    ready,
  );
  await shot(page, "qb-14-cancelled");
  api.wait = new Promise<void>((resolve) => {
    release = resolve;
  });
  api.outcome = "success";
  api.lateCancel = true;
  await run(page);
  await page.getByRole("button", { name: "Cancel query" }).click();
  await expect(page.getByText(/query has already finished/i)).toBeVisible(
    ready,
  );
  release();
  await expect(
    page.getByText("The query completed before cancellation."),
  ).toBeVisible(ready);
});

test("imported context, permission-filtered save, edit, and unsaved guard", async ({
  page,
}) => {
  const api = await setup(page, "analyst");
  await page.goto("/questions/new?source=files&table=imported");
  await expect(
    step(page, "source").getByText("uploads.imported_sales"),
  ).toBeVisible(ready);
  await page.getByRole("button", { name: "View SQL" }).click();
  await expect(page.getByText("SELECT amount FROM public.orders")).toBeVisible(
    ready,
  );
  await expect(
    page.getByRole("button", { name: "Open copy in SQL workspace" }),
  ).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.getByLabel("Question name").fill("Imported summary");
  await page
    .getByRole("button", { name: "Save question", exact: true })
    .click();
  const save = page.getByRole("dialog");
  await expect(
    save.getByRole("option", { name: "Read only reports" }),
  ).toHaveCount(0);
  await save
    .getByRole("combobox", { name: "Destination collection" })
    .selectOption("editable");
  await save.getByLabel(/Cache lifetime/).fill("0");
  await shot(page, "qb-19-save");
  await save
    .getByRole("button", { name: "Save question", exact: true })
    .click();
  await expect
    .poll(() => api.saves[0])
    .toMatchObject({
      data_source_id: "files",
      collection_id: "editable",
      cache_ttl: 0,
      query_spec: { source: { table_id: "imported" } },
    });
  await expect(page.getByText("Saved", { exact: true }).first()).toBeVisible(
    ready,
  );
  await page.getByLabel("Question name").fill("Unsaved draft");
  await page
    .locator("aside")
    .getByRole("link", { name: "Home", exact: true })
    .click();
  await expect(
    page.getByRole("dialog").getByText("Discard changes?"),
  ).toBeVisible(ready);
  await shot(page, "qb-19-unsaved");
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await page.goto("/questions/daily/edit");
  await expect(page.getByLabel("Question name")).toHaveValue("Daily orders");
  await page
    .getByRole("button", { name: "Save question", exact: true })
    .click();
  await page.getByRole("button", { name: "Update question" }).click();
  await expect.poll(() => api.requests).toContain("PATCH questions/daily");
});

test("Viewer restriction isolates request surface", async ({ page }) => {
  const api = await setup(page, "viewer");
  await page.goto(context);
  await expect(page.getByRole("alert")).toBeVisible(ready);
  expect(
    api.requests.some((r) => /data-sources|query\/|questions/.test(r)),
  ).toBe(false);
  await shot(page, "qb-permission");
});

test("rapid source switching rejects stale metadata and isolates unauthorized URL", async ({
  page,
}) => {
  const api = await setup(page);
  let release!: () => void;
  api.schemaWait = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.goto("/questions/new?source=secret&table=secret");
  await expect(
    page.getByRole("button", { name: "Uploaded files" }),
  ).toBeVisible(ready);
  await page.getByRole("button", { name: "Uploaded files" }).click();
  await expect(
    page.getByRole("button", { name: /uploads.imported_sales/ }),
  ).toBeVisible(ready);
  release();
  await expect(page.getByRole("button", { name: /public.orders/ })).toHaveCount(
    0,
  );
  expect(api.requests.some((r) => r.includes("secret"))).toBe(false);
});

test("no permitted sources state is accessible to authors", async ({
  page,
}) => {
  const api = await setup(page);
  api.noSources = true;
  await page.goto("/questions/new");
  await expect(page.getByText("No permitted data sources")).toBeVisible(ready);
  await shot(page, "qb-no-sources");
});

for (const locale of ["uz", "ru"] as const)
  test("dark analytical workspace " + locale, async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.setViewportSize({ width: 1280, height: 820 });
    await setup(page, "admin", locale);
    await page.goto(context);
    await expect(step(page, "source").getByText("public.orders")).toBeVisible(
      ready,
    );
    const execute = locale === "uz" ? "So‘rovni bajarish" : "Выполнить запрос";
    await page
      .getByRole("button", { name: execute, exact: true })
      .first()
      .click();
    await expect(page.getByText("Toshkent", { exact: true })).toBeVisible(
      ready,
    );
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(1280);
    await shot(page, "qb-20-dark-1280-" + locale);
  });

test("Global New and Data Explorer enter the same Questions workspace", async ({
  page,
}) => {
  const api = await setup(page);
  await page.goto("/");
  await page.getByRole("button", { name: "New", exact: true }).click();
  await page.getByRole("menuitem", { name: /Visual Question/ }).click();
  await expect(
    page.getByRole("heading", { name: "Select starting data" }),
  ).toBeVisible(ready);
  await expect(
    page.getByRole("link", { name: "Questions", exact: true }).first(),
  ).toHaveAttribute("aria-current", "page");
  await page.goto("/data?source=sales&table=orders");
  await page.getByRole("link", { name: "New Question", exact: true }).click();
  await expect(page).toHaveURL(/questions\/new\?source=sales&table=orders/);
  await expect(step(page, "source").getByText("public.orders")).toBeVisible(
    ready,
  );
  expect(
    api.requests.filter(
      (request) => request === "GET data-sources/sales/schema",
    ).length,
  ).toBeLessThanOrEqual(3);
});
