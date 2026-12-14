import { expect, test, type Page } from "@playwright/test";
import type {
  ColumnOut,
  DataSourceOut,
  Locale,
  Role,
  SchemaTreeOut,
  TableOut,
} from "../src/shared/api";
import { user } from "../src/test-user";

test.describe.configure({ mode: "parallel" });
test.use({
  viewport: { width: 1440, height: 900 },
  colorScheme: "light",
  reducedMotion: "reduce",
});
const time = "2026-12-12T08:00:00Z";
const source: DataSourceOut = {
  id: "erp",
  name: "Production ERP",
  engine: "postgres",
  host: "erp.invalid",
  username: "read_only",
  database: "production",
  port: 5432,
  has_password: true,
  access_level: "sql",
  options: {},
  created_at: time,
  updated_at: time,
  last_synced_at: time,
  last_scanned_at: time,
  sync_status: "ok",
  sync_error: null,
};
const columns: ColumnOut[] = [
  ["order_id", "bigint", "id"],
  ["customer", "varchar", "string"],
  ["net_total", "numeric", "number"],
  ["created_at", "timestamp", "datetime"],
  ["archived", "boolean", "boolean"],
  ["note", "varchar", "string"],
  ["email", "varchar", "string"],
  ["currency", "varchar", "category"],
  ["discount", "numeric", "number"],
  ["country", "varchar", "category"],
  ["reference_number", "varchar", "string"],
].map(([name, db_type, semantic_type], position) => ({
  id: name,
  name,
  db_type,
  semantic_type: semantic_type as ColumnOut["semantic_type"],
  position: position + 1,
  is_pk: position === 0,
  fk_column_id: position === 1 ? "account_id" : null,
  stats: position === 2 ? { min: 0, max: 14832, null_count: 0 } : {},
}));
const table = (
  id: string,
  name: string,
  schema_name = "public",
  type: TableOut["type"] = "table",
): TableOut => ({ id, name, schema_name, type, row_estimate: 25000, columns });
const ledger = table("ledger", "orders_ledger");
const archive = table("archive", "audit_archive_2026");
const summary = table("summary", "daily_summary", "analytics", "view");
const upload = table("imported", "imported_sales", "uploads");
const accounts = {
  ...table("accounts", "customers"),
  columns: [{ ...columns[0], id: "account_id", name: "account_id" }],
};
const initialPath = "/data?source=erp&table=ledger";
const makeGate = () => {
  let release!: () => void;
  const wait = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { wait, release };
};
const shot = (page: Page, name: string) =>
  page.screenshot({
    path: "test-results/data-explorer/" + name + ".png",
    animations: "disabled",
  });

async function prepare(
  page: Page,
  role: Role = "admin",
  locale: Locale = "en",
) {
  const state = {
    sources: [
      { ...source, access_level: role === "analyst" ? "query_builder" : "sql" },
      { ...source, id: "files", engine: "files", name: "Imported reports" },
    ] as DataSourceOut[],
    listError: false,
    schemaError: 0,
    previewError: 0,
    valuesError: false,
    empty: false,
    polls: 0,
    posts: 0,
    terminal: "success",
    requests: [] as string[],
    sourceWait: Promise.resolve(),
    schemaWait: Promise.resolve(),
    previewWait: Promise.resolve(),
    valuesWait: Promise.resolve(),
  };
  await page.route("**/api/v1/**", async (route) => {
    const key = new URL(route.request().url()).pathname.slice(8);
    state.requests.push(key);
    const send = (json: unknown, status = 200) =>
      route.fulfill({
        json,
        status,
        headers: { "x-request-id": "exp-fixture" },
      });
    if (key === "setup/status") return send({ needs_setup: false });
    if (key === "me") return send({ ...user, role, locale });
    if (key === "collections") return send([]);
    if (key === "data-sources") {
      await state.sourceWait;
      return state.listError ? send({}, 503) : send(state.sources);
    }
    if (key === "data-sources/erp/sync") {
      state.posts++;
      return send(
        { job_id: "schema-job-" + state.posts, status: "queued" },
        202,
      );
    }
    if (key === "jobs/schema-job-" + state.posts) {
      state.polls++;
      const status =
        state.polls === 1
          ? "queued"
          : state.polls === 2
            ? "running"
            : state.terminal;
      if (status === "success" || status === "failed")
        state.sources[0].sync_status = status === "success" ? "ok" : "failed";
      return send({ id: "schema-job", status, progress: 0 });
    }
    const match = /^data-sources\/(erp|files)\/schema$/.exec(key);
    if (match) {
      if (match[1] === "erp") await state.schemaWait;
      if (state.schemaError) return send({}, state.schemaError);
      const current = state.sources.find((item) => item.id === match[1])!;
      const data: SchemaTreeOut = {
        data_source_id: current.id,
        sync_status: current.sync_status,
        last_synced_at: current.last_synced_at,
        schemas: state.empty
          ? []
          : current.id === "erp"
            ? [
                { name: "public", tables: [ledger, archive, accounts] },
                { name: "analytics", tables: [summary] },
              ]
            : [{ name: "uploads", tables: [upload] }],
      };
      return send(data);
    }
    const preview = /^tables\/(.+)\/preview$/.exec(key);
    if (preview) {
      if (preview[1] === "ledger") await state.previewWait;
      if (state.previewError)
        return send({ error: { code: "QUERY_TIMEOUT" } }, state.previewError);
      const rows =
        preview[1] === "archive"
          ? []
          : Array.from({ length: 100 }, (_, index) => [
              index + 1001,
              preview[1] === "ledger" ? "Northwind Imports" : "Imported value",
              index ? 2487.5 : 0,
              "2026-12-12T08:22:00Z",
              false,
              "",
              null,
              "UZS",
              12.5,
              "Uzbekistan",
              "A long value that should stay inside its preview cell and be truncated",
            ]);
      return send({ table_id: preview[1], columns, rows });
    }
    if (key === "columns/net_total/values") {
      await state.valuesWait;
      return state.valuesError
        ? send({}, 503)
        : send({ column_id: "net_total", values: [0, 42] });
    }
    if (key.startsWith("columns/"))
      return send({ column_id: key.split("/")[1], values: null });
    return send({}, 404);
  });
  return state;
}

test("Admin preview, wide overflow, metadata and on-demand values", async ({
  page,
}) => {
  const state = await prepare(page);
  await page.goto(initialPath);
  const region = page.getByRole("region", { name: "Data Preview" });
  await expect(region.getByRole("table")).toBeVisible();
  await expect(
    page.getByText("Preview rows · 100 / 100 maximum"),
  ).toBeVisible();
  await expect(
    region.getByRole("row").nth(1).getByText("0", { exact: true }),
  ).toBeVisible();
  await expect(region.getByRole("row").nth(1).getByText("False")).toBeVisible();
  await expect(region.getByRole("row").nth(1).getByText("NULL")).toBeVisible();
  await expect(
    region.getByRole("row").nth(1).getByLabel("Empty string"),
  ).toBeVisible();
  await expect(
    region.getByRole("row").nth(1).getByText("12.12.2026 13:22"),
  ).toBeVisible();
  expect(
    await region.evaluate(
      (element) => element.scrollWidth > element.clientWidth,
    ),
  ).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    1440,
  );
  await shot(page, "populated");
  await region.evaluate((element) => {
    element.scrollLeft = element.scrollWidth;
  });
  await expect(
    region.getByRole("columnheader", { name: "reference_number" }),
  ).toBeInViewport();
  await shot(page, "wide-preview");
  await page.getByRole("tab", { name: "Columns" }).click();
  await expect(
    page.getByRole("table", { name: "Table metadata" }),
  ).toBeVisible();
  expect(state.requests.some((key) => key.startsWith("columns/"))).toBe(false);
  await shot(page, "columns");
  const trigger = page
    .getByRole("table", { name: "Table metadata" })
    .getByRole("button", { name: "net_total" });
  await trigger.click();
  const drawer = page.getByRole("dialog", { name: "net_total" });
  await expect(drawer.getByText("Cached distinct values")).toBeVisible();
  await expect(drawer.getByText("42", { exact: true })).toBeVisible();
  await expect(drawer.getByText("0", { exact: true })).toHaveCount(3);
  await expect(drawer.getByText("—", { exact: true })).toHaveCount(1);
  await shot(page, "column-detail");
  await page.keyboard.press("Escape");
  await expect(drawer).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(
    page.getByRole("link", { name: "Source details" }),
  ).toHaveAttribute("href", "/admin/sources/erp");
  await page.getByRole("link", { name: "New Question" }).click();
  await expect(page).toHaveURL(/questions\/new\?source=erp&table=ledger$/);
  await page.goBack();
  await page.getByRole("link", { name: "Open SQL" }).click();
  await expect(page).toHaveURL(/questions\/sql\?source=erp$/);
});

test("Analyst switches sources, searches and restores expansion", async ({
  page,
}) => {
  await prepare(page, "analyst");
  await page.goto(initialPath);
  await expect(page.getByRole("link", { name: "New Question" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Open SQL" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Sync schema" })).toHaveCount(
    0,
  );
  await shot(page, "analyst");
  const search = page.getByRole("textbox", { name: "Search schemas, tables…" });
  const branch = page.getByRole("button", { name: /analytics/ });
  await branch.focus();
  await page.keyboard.press("Enter");
  await expect(branch).toHaveAttribute("aria-expanded", "true");
  await search.fill("summary");
  await expect(
    page.getByRole("button", { name: /daily_summary/ }),
  ).toBeVisible();
  await shot(page, "schema-search");
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(branch).toHaveAttribute("aria-expanded", "true");
  await page.getByRole("combobox", { name: "Data source" }).click();
  await shot(page, "source-selector");
  await page.getByRole("option", { name: "Imported reports" }).click();
  await expect(
    page.getByRole("button", { name: "imported_sales" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "imported_sales" }).click();
  await expect(
    page.getByRole("heading", { name: "uploads.imported_sales" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Open SQL" })).toBeVisible();
});

test("Viewer direct route and forged IDs do not fetch protected resources", async ({
  page,
}) => {
  const state = await prepare(page, "viewer");
  await page.goto(initialPath);
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page.getByText("orders_ledger")).toHaveCount(0);
  expect(
    state.requests.some((key) => /^(data-sources|tables|columns)/.test(key)),
  ).toBe(false);
  await shot(page, "forbidden");
});

test("Empty sources, unsynced and empty schemas are distinct", async ({
  page,
}) => {
  const state = await prepare(page);
  const sources = state.sources;
  state.sources = [];
  await page.goto("/data");
  await expect(page.getByText("No data sources available")).toBeVisible();
  await shot(page, "no-sources");
  state.sources = sources;
  state.empty = true;
  state.sources[0].sync_status = "never";
  state.sources[0].last_synced_at = null;
  await page.reload();
  await expect(page.getByText("No synchronized schemas yet")).toBeVisible();
  await shot(page, "unsynchronized");
  state.sources[0].sync_status = "ok";
  state.sources[0].last_synced_at = time;
  await page.reload();
  await expect(
    page.getByText("No tables or views in this source"),
  ).toBeVisible();
  await shot(page, "empty-schema");
});

test("Empty preview headers survive and search can recover", async ({
  page,
}) => {
  await prepare(page);
  await page.goto("/data?source=erp&table=archive");
  await expect(page.getByText("This table has no preview rows")).toBeVisible();
  await expect(
    page.getByRole("columnheader", { name: "order_id" }),
  ).toBeVisible();
  await page
    .getByRole("textbox", { name: "Search schemas, tables…" })
    .fill("not-found");
  await expect(page.getByText("No matching objects")).toBeVisible();
  await shot(page, "empty-table-search");
});

test("Preview timeout retry keeps schema interactive", async ({ page }) => {
  const state = await prepare(page);
  state.previewError = 400;
  await page.goto(initialPath);
  await expect(page.getByText("Preview query timed out")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "orders_ledger" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Copy request ID exp-fixture" }),
  ).toBeVisible();
  await shot(page, "preview-error");
  state.previewError = 0;
  await page.getByRole("button", { name: "Retry preview" }).click();
  await expect(
    page.getByText("Preview rows · 100 / 100 maximum"),
  ).toBeVisible();
  await shot(page, "preview-recovery");
});

test("Scoped recovery works for backend, schema and cached column data", async ({
  page,
}) => {
  const state = await prepare(page);
  state.listError = true;
  await page.goto(initialPath);
  await expect(page.getByRole("alert")).toBeVisible();
  await shot(page, "backend-unavailable");
  state.listError = false;
  state.schemaError = 503;
  await page.getByRole("button", { name: "Retry", exact: true }).click();
  await expect(page.getByText("Could not load schema metadata")).toBeVisible();
  await shot(page, "schema-error");
  state.schemaError = 0;
  await page.getByRole("button", { name: "Retry", exact: true }).click();
  await expect(page.getByRole("table", { name: "Data Preview" })).toBeVisible();
  await page.getByRole("tab", { name: "Columns" }).click();
  const gate = makeGate();
  state.valuesWait = gate.wait;
  state.valuesError = true;
  await page
    .getByRole("table", { name: "Table metadata" })
    .getByRole("button", { name: "net_total" })
    .click();
  const drawer = page.getByRole("dialog", { name: "net_total" });
  await expect(drawer.getByRole("status")).toBeVisible();
  await shot(page, "loading-column-values");
  gate.release();
  await expect(drawer.getByText("Could not load cached values")).toBeVisible();
  await shot(page, "column-values-error");
  state.valuesError = false;
  await drawer.getByRole("button", { name: "Retry", exact: true }).click();
  await expect(drawer.getByText("42", { exact: true })).toBeVisible();
});

test("Synchronization polls queued and running, then refreshes cached schema", async ({
  page,
}) => {
  const state = await prepare(page);
  await page.goto(initialPath);
  await expect(
    page.getByRole("heading", { name: "public.orders_ledger" }),
  ).toBeVisible();
  const action = page.getByRole("button", { name: "Sync schema" });
  await action.click();
  await expect(page.getByText("Synchronization queued")).toBeVisible();
  await expect(action).toBeDisabled();
  await expect(page.getByText("Synchronizing schema…")).toBeVisible();
  await expect(page.getByText(/Cached metadata/)).toBeVisible();
  await shot(page, "synchronizing");
  await expect(action).toBeEnabled({ timeout: 9000 });
  expect(state.posts).toBe(1);
  expect(state.polls).toBe(3);
  await expect
    .poll(
      () =>
        state.requests.filter((key) => key === "data-sources/erp/schema")
          .length,
    )
    .toBeGreaterThan(1);
  state.polls = 0;
  state.terminal = "failed";
  await action.click();
  await expect(
    page.getByText("Schema synchronization failed", { exact: true }),
  ).toBeVisible({ timeout: 9000 });
  await expect(
    page.getByRole("button", { name: "orders_ledger" }),
  ).toBeVisible();
  await shot(page, "sync-failed");
});

test("Late responses from previous tables and sources cannot replace the current workspace", async ({
  page,
}) => {
  const state = await prepare(page);
  const sources = makeGate(),
    schema = makeGate(),
    preview = makeGate();
  state.sourceWait = sources.wait;
  state.schemaWait = schema.wait;
  state.previewWait = preview.wait;
  await page.goto(initialPath);
  await expect.poll(() => state.requests.includes("data-sources")).toBe(true);
  await shot(page, "loading-sources");
  sources.release();
  await expect(
    page.getByRole("combobox", { name: "Data source" }),
  ).toBeVisible();
  await shot(page, "loading-schema");
  schema.release();
  await expect
    .poll(() => state.requests.includes("tables/ledger/preview"))
    .toBe(true);
  await shot(page, "loading-preview");
  await page.getByRole("button", { name: "audit_archive_2026" }).click();
  await expect(page.getByText("This table has no preview rows")).toBeVisible();
  await page.getByRole("combobox", { name: "Data source" }).click();
  await page.getByRole("option", { name: "Imported reports" }).click();
  await page.getByRole("button", { name: "imported_sales" }).click();
  preview.release();
  await expect(
    page.getByRole("heading", { name: "uploads.imported_sales" }),
  ).toBeVisible();
  await expect(page.getByText("Northwind Imports")).toHaveCount(0);
});

test("Unknown table and source IDs and forbidden metadata stay isolated", async ({
  page,
}) => {
  const state = await prepare(page);
  await page.goto("/data?source=erp&table=forged");
  await expect(
    page.getByText("This resource is unavailable or access is restricted."),
  ).toBeVisible();
  expect(state.requests.includes("tables/forged/preview")).toBe(false);
  await page.goto("/data?source=forged&table=ledger");
  await expect(
    page.getByText("This resource is unavailable or access is restricted."),
  ).toBeVisible();
  expect(state.requests.includes("data-sources/forged/schema")).toBe(false);
  state.schemaError = 403;
  await page.goto(initialPath);
  await expect(page.getByRole("alert").first()).toBeVisible();
  await expect(page.getByText("orders_ledger")).toHaveCount(0);
  expect(state.requests.includes("tables/ledger/preview")).toBe(false);
});

for (const [locale, tab] of [
  ["uz", "Ma’lumot namunasi"],
  ["ru", "Предпросмотр данных"],
] as const) {
  test(
    locale + " localized, dark 1280px layout with collapsed navigation",
    async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.emulateMedia({ colorScheme: "dark" });
      await page.addInitScript(
        (id) => localStorage.setItem("smaug.sidebar." + id, "collapsed"),
        user.id,
      );
      await prepare(page, "admin", locale);
      await page.goto(initialPath);
      await expect(page.getByRole("region", { name: tab })).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(1280);
      await shot(page, "dark-1280-" + locale);
    },
  );
}
