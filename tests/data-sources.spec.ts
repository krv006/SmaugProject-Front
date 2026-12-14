import { test, expect, type Page } from "@playwright/test";
import { user } from "../src/test-user";
import type { DataSourceOut, JobStatus, Role, Locale } from "../src/shared/api";
test.use({
  viewport: { width: 1440, height: 900 },
  colorScheme: "light",
  reducedMotion: "reduce",
});
const path = "/admin/sources";
const time = "2026-12-12T08:00:00Z";
const source: DataSourceOut = {
  id: "a",
  name: "Production ERP",
  host: "erp.internal.invalid",
  username: "report_reader",
  engine: "postgres",
  database: "production",
  port: 5432,
  options: { ssl_mode: "verify" },
  has_password: true,
  access_level: "sql",
  created_at: time,
  updated_at: time,
  last_synced_at: time,
  last_scanned_at: null,
  sync_status: "ok",
  sync_error: null,
};
async function prepare(page: Page, role: Role = "admin") {
  const state = {
    locale: "en" as Locale,
    rows: [
      { ...source },
      {
        ...source,
        id: "b",
        name: "Finance Ledger",
        engine: "mssql",
        port: 1433,
        sync_status: "failed",
      },
      {
        ...source,
        id: "c",
        name: "Marketing Analytics",
        engine: "mysql",
        port: 3306,
        sync_status: "never",
        last_synced_at: null,
      },
      {
        ...source,
        id: "d",
        name: "Hududlar bo‘yicha ta’minot va ishlab chiqarish ko‘rsatkichlari",
        host: "very-long-reporting-hostname.invalid",
      },
      { ...source, id: "f", engine: "files", name: "Uploads" },
    ] as DataSourceOut[],
    listError: false,
    delay: Promise.resolve(),
    wait: Promise.resolve(),
    warning: false,
    bad: false,
    removeError: true,
    job: "running" as JobStatus,
    polls: 0,
    patch: {},
    put: {},
    tests: 0,
  };
  await page.route("**/api/v1/**", async (r) => {
    const req = r.request(),
      key = new URL(req.url()).pathname.slice(8);
    const send = (json: unknown, status = 200) => r.fulfill({ json, status });
    const s = state.rows[0];
    const check = {
      ok: true,
      read_only: !state.warning,
      server_version: "PostgreSQL 16",
    };
    if (key === "setup/status") return send({ needs_setup: false });
    if (key === "me") return send({ ...user, role, locale: state.locale });
    if (key === "collections") return send([]);
    if (key === "groups")
      return send([
        { id: "g", name: "Finance" },
        { id: "h", name: "Analytics" },
      ]);
    if (key === "data-sources/test") {
      state.tests++;
      await state.wait;
      return state.bad
        ? send(
            {
              error: {
                code: "CONNECTION_FAILED",
                details: { reason: "auth_failed" },
              },
            },
            400,
          )
        : send(check);
    }
    if (key === "data-sources") {
      await state.delay;
      if (state.listError) return send({}, 500);
      if (req.method() === "POST") {
        const body = req.postDataJSON();
        Object.assign(s, {
          name: body.name,
          engine: body.engine,
          port: body.port,
          host: body.host,
          database: body.database,
          username: body.username,
          sync_status: "never",
        });
        return send({ ...s, check, sync_job_id: "j" }, 201);
      }
      return send(state.rows);
    }
    if (key === "data-sources/a") {
      if (req.method() === "DELETE") {
        if (state.removeError) return send({}, 409);
        state.rows.shift();
        return r.fulfill({ status: 204 });
      }
      if (req.method() === "PATCH") {
        state.patch = req.postDataJSON();
        Object.assign(s, state.patch);
      }
      return send(s);
    }
    if (key === "data-sources/a/schema")
      return send({
        schemas: ["public", "analytics", "monthly_reporting"].map((name) => ({
          name,
          tables: [
            {
              name: "orders",
              id: "t",
              type: "table",
              columns: [],
              row_estimate: 405,
            },
          ],
        })),
      });
    if (key === "data-sources/a/permissions") {
      if (req.method() === "PUT") state.put = req.postDataJSON();
      return send([
        { group_id: "h", group_name: "Analytics", level: "query_builder" },
      ]);
    }
    if (key === "data-sources/a/sync")
      return send({ job_id: "j", status: "queued" }, 202);
    if (key === "jobs/j") {
      state.polls++;
      s.sync_status =
        state.job === "success"
          ? "ok"
          : state.job === "failed"
            ? "failed"
            : "running";
      return send({
        status: state.job,
        id: "j",
        target_id: "a",
        type: "sync",
        progress: 45,
      });
    }
    return send({}, 404);
  });
  return state;
}
async function shot(p: Page, title: string) {
  await p.evaluate(() => document.fonts.ready);
  await p.mouse.move(0, 0);
  await p.screenshot({
    path: "test-results/data-sources/" + title + ".png",
    animations: "disabled",
  });
  expect(
    await p.locator("main").evaluate((x) => x.scrollWidth <= x.clientWidth),
  ).toBeTruthy();
}
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
test("list, filters, real test status, dark and locales", async ({
  page: p,
}) => {
  const state = await prepare(p);
  await p.goto(path);
  await expect(p.locator("tbody tr")).toHaveCount(4);
  await shot(p, "list");
  await p.getByRole("searchbox").fill("missing");
  await shot(p, "no-match");
  await button(p, "Clear filters").click();
  await p.getByLabel("Engine", { exact: true }).selectOption("mysql");
  await expect(p.locator("tbody tr")).toHaveCount(1);
  await p.getByLabel("Engine", { exact: true }).selectOption("");
  await button(p, "Actions · Production ERP").click();
  await p.getByRole("menuitem", { name: "Test connection" }).click();
  await expect(
    p.getByText("Read-only verified", { exact: false }),
  ).toBeVisible();
  await p.keyboard.press("Escape");
  await p.getByLabel("Connection", { exact: true }).selectOption("passed");
  await expect(p.locator("tbody tr")).toHaveCount(1);
  await p.getByLabel("Connection", { exact: true }).selectOption("");
  await p.emulateMedia({ colorScheme: "dark" });
  await expect(p.locator("html")).toHaveClass(/dark/);
  await shot(p, "dark");
  await p.emulateMedia({ colorScheme: "light" });
  await p.setViewportSize({ width: 1280, height: 800 });
  for (const locale of ["en", "uz", "ru"] as const) {
    state.locale = locale;
    await p.reload();
    await expect(p.locator("tbody tr")).toHaveCount(4);
    await shot(p, "desktop-" + locale);
  }
});
test("loading error retry and empty", async ({ page: p }) => {
  const state = await prepare(p);
  let release!: () => void;
  state.delay = new Promise((r) => (release = r));
  await p.goto(path);
  await expect(p.locator("main h1")).toBeVisible();
  await expect(p.locator("main [data-slot=skeleton]").first()).toBeVisible();
  await shot(p, "loading");
  state.listError = true;
  release();
  await expect(p.locator("main [role=alert]")).toBeVisible();
  await shot(p, "error");
  state.listError = false;
  state.rows = [];
  await button(p, "Retry").click();
  await expect(p.getByText("No databases connected yet")).toBeVisible();
  await shot(p, "empty");
});
test("create, test outcomes, invalidate success and stop polling", async ({
  page: p,
}) => {
  const state = await prepare(p);
  await p.goto(path + "/new");
  await expect(p.getByRole("dialog")).toBeVisible();
  await shot(p, "picker");
  await p.getByRole("button", { name: /MariaDB/ }).click();
  await expect(p.locator("#ds-port")).toHaveValue("3306");
  await p
    .getByRole("dialog")
    .getByRole("combobox")
    .first()
    .selectOption("postgres");
  await expect(p.locator("#ds-port")).toHaveValue("5432");
  for (const [k, v] of Object.entries({
    name: "Inventory",
    host: "demo.invalid",
    database: "warehouse",
    username: "reader",
  }))
    await p.locator("#ds-" + k).fill(v);
  await shot(p, "form");
  await button(p, "Advanced settings").click();
  await p
    .getByText("SSH tunneling is unavailable in this API.")
    .scrollIntoViewIfNeeded();
  await shot(p, "advanced");
  state.bad = true;
  await button(p, "Test connection").click();
  await expect(p.getByText("Check the username and password.")).toBeVisible();
  await shot(p, "test-error");
  let release!: () => void;
  state.wait = new Promise((r) => (release = r));
  state.bad = false;
  await button(p, "Test connection").click();
  await expect(p.getByText("Testing connection…")).toBeVisible();
  await shot(p, "testing");
  release();
  await expect(p.getByText(/Read-only verified/)).toBeVisible();
  await shot(p, "test-success");
  state.warning = true;
  await button(p, "Test connection").click();
  await expect(p.getByText(/Write privileges detected/)).toBeVisible();
  await shot(p, "warning");
  state.warning = false;
  await p.locator("#ds-host").fill("another.invalid");
  await expect(p.getByText(/Write privileges detected/)).toHaveCount(0);
  await button(p, "Save").click();
  await expect(p).toHaveURL(path + "/a");
  await expect(p.getByText("45%")).toBeVisible();
  await shot(p, "running");
  state.job = "success";
  await expect(p.getByText("Synced", { exact: true })).toBeVisible();
  const n = state.polls;
  await p.waitForTimeout(2300);
  expect(state.polls).toBe(n);
});
test("detail, edit, permissions, failed sync and delete recovery", async ({
  page: p,
}) => {
  const state = await prepare(p);
  await p.goto(path + "/a");
  await expect(p.getByText("public", { exact: true })).toBeVisible();
  await shot(p, "detail");
  await button(p, "Edit settings").click();
  await p.locator("#ds-name").fill("Updated");
  await shot(p, "edit");
  await p.keyboard.press("Escape");
  await expect(p.getByText("Discard unsaved changes?")).toBeVisible();
  await shot(p, "unsaved");
  await p.keyboard.press("Escape");
  await button(p, "Save").click();
  await expect(p.locator("main h1")).toHaveText("Updated");
  expect(state.patch).toEqual({ name: "Updated" });
  await button(p, "Permissions").click();
  await p.getByLabel("Finance").selectOption("sql");
  await shot(p, "permissions");
  await button(p, "Save").click();
  await expect(p.getByRole("dialog")).toHaveCount(0);
  expect(state.put).toEqual({
    permissions: [
      { group_id: "h", level: "query_builder" },
      { group_id: "g", level: "sql" },
    ],
  });
  await button(p, "Sync schema").click();
  await expect(p.getByText("45%")).toBeVisible();
  state.job = "failed";
  await expect(p.getByText("Failed", { exact: true })).toBeVisible();
  await expect(p.getByText("public", { exact: true })).toBeVisible();
  await shot(p, "sync-failed");
  await button(p, "Delete source").click();
  const confirm = p
    .getByRole("dialog")
    .getByRole("button", { name: "Delete source" });
  await expect(confirm).toBeVisible();
  await expect(button(p, "Cancel")).toBeFocused();
  await shot(p, "delete");
  await confirm.click();
  await expect(p.getByRole("alert")).toContainText("Conflict");
  await shot(p, "delete-error");
  state.removeError = false;
  await confirm.click();
  await expect(p).toHaveURL(path);
  await expect(p.getByText("Updated", { exact: true })).toHaveCount(0);
});
test("no management for analysts or viewers", async ({ page: p }) => {
  for (const role of ["analyst", "viewer"] as const) {
    await p.unrouteAll();
    await prepare(p, role);
    await p.goto(path + "/a");
    await expect(p.getByText("Access denied.")).toBeVisible();
    await expect(button(p, "Edit settings")).toHaveCount(0);
  }
});
test("browser back asks before abandoning a new source", async ({
  page: p,
}) => {
  await prepare(p);
  await p.goto(path);
  await p.locator('main a[href="/admin/sources/new"]').click();
  await p.getByRole("button", { name: /PostgreSQL/ }).click();
  await p.locator("#ds-name").fill("Draft");
  await p.goBack();
  await expect(p.getByText("Discard unsaved changes?")).toBeVisible();
  await button(p, "Discard changes").click();
  await expect(p).toHaveURL(path);
  await expect(p.getByRole("dialog")).toHaveCount(0);
});
test("cancelled test cannot update the next drawer", async ({ page: p }) => {
  const state = await prepare(p);
  let release!: () => void;
  state.wait = new Promise((r) => (release = r));
  await p.goto(path + "/a");
  await button(p, "Edit settings").click();
  await p.getByRole("dialog").getByText("Test connection").click();
  await expect.poll(() => state.tests).toBe(1);
  await button(p, "Cancel").click();
  await button(p, "Edit settings").click();
  release();
  await expect(p.getByRole("dialog")).not.toContainText("Read-only verified");
});
