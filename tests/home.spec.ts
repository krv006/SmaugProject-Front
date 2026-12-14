import { expect, test, type Page } from "@playwright/test";
import { user } from "../src/test-user";
import type { Role, Locale } from "../src/shared/api";

test.use({
  viewport: { width: 1440, height: 900 },
  colorScheme: "light",
  reducedMotion: "reduce",
});
const folders = [
  "Sales & Distribution",
  "Ishlab chiqarish va ta’minot bo‘limi",
  "Финансовая аналитика Q1–Q2",
  "Inventory & Logistics",
].map((name, i) => ({
  name,
  id: "c" + i,
  is_personal: false,
  parent_id: null,
  level: "view",
}));
const dashboards = [
  [
    "Regional Sales & Distribution",
    "Order volume, warehouse dispatch and channel margin across regions.",
  ],
  [
    "Q2 Manufacturing Output & Yield",
    "Line throughput, shift scrap rate and raw material consumption.",
  ],
  [
    "Финансовый контроль и маржа — подробная аналитика по всем филиалам",
    "Monthly cash collection, overdue invoices and gross profit by SKU.",
  ],
].map(([name, description], i) => ({
  id: "d" + i,
  name,
  description,
  collection_id: "c" + i,
}));
const questions = [
  "Ishlab chiqarish va ta’minot bo‘limi — oylik qoldiqlar tahlili va hududlar kesimida taqqoslash",
  "Gross Margin by SKU & Distribution Channel",
  "Отгрузка по складам Ташкента и Самарканда",
  "Accounts Receivable Aging (> 30 Days)",
].map((name, i) => ({
  id: "q" + i,
  name,
  mode: i === 1 ? "sql" : "builder",
  viz_type: ["table", "bar", "line", "table"][i],
  collection_id: "c" + i,
}));
async function prepare(page: Page, role: Role, empty = false) {
  const state: {
    data: Record<string, unknown>;
    errors: Record<string, number>;
    calls: Record<string, number>;
    locale: Locale;
    delay: Record<string, Promise<void>>;
  } = {
    data: {
      collections: empty ? [] : folders,
      questions: empty ? [] : questions,
      dashboards: empty ? [] : dashboards,
      files: [],
      "data-sources": empty
        ? []
        : [{ engine: "postgres", access_level: "sql", sync_status: "ok" }],
      "questions/q0": questions[0],
      "dashboards/d0": dashboards[0],
    },
    errors: {},
    calls: {},
    locale: "en",
    delay: {},
  };
  await page.route("**/api/v1/**", async (r) => {
    const key = new URL(r.request().url()).pathname.slice(8);
    state.calls[key] = (state.calls[key] ?? 0) + 1;
    if (key === "setup/status")
      return r.fulfill({ json: { needs_setup: false } });
    if (key === "me")
      return r.fulfill({
        json: {
          ...user,
          role,
          locale: state.locale,
          full_name: "Dilshod Karimov",
        },
      });
    await state.delay[key];
    if (state.errors[key])
      return r.fulfill({
        status: state.errors[key],
        headers: { "X-Request-ID": "req-home-" + key },
        json: { error: { message: "internal detail" } },
      });
    return r.fulfill({ json: state.data[key] ?? [] });
  });
  return state;
}
async function shot(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  expect(
    await page.locator("main").evaluate((e) => e.scrollWidth <= e.clientWidth),
  ).toBe(true);
  await page.mouse.move(0, 0);
  await page.screenshot({
    path: "test-results/home/" + name + ".png",
    animations: "disabled",
  });
}
const link = (page: Page, path: string) =>
  page.locator('main a[href="' + path + '"]');
async function populated(page: Page) {
  await expect(link(page, "/questions/q0")).toBeVisible();
  await expect(link(page, "/dashboards/d0")).toBeVisible();
  await expect(link(page, "/collections/c0")).toBeVisible();
}
test("admin first run and partially completed onboarding", async ({ page }) => {
  const state = await prepare(page, "admin", true);
  await page.goto("/");
  await expect(page.getByText("No sources connected")).toBeVisible();
  await expect(page.locator("main li")).toHaveCount(4);
  await expect(link(page, "/questions/new")).toHaveCount(0);
  await expect(page.getByText("No dashboards yet")).toBeVisible();
  await expect(page.getByText("No saved questions yet")).toBeVisible();
  await shot(page, "admin-first");
  await link(page, "/admin/sources/new").click();
  await expect(page).toHaveURL("/admin/sources/new");
  state.data["data-sources"] = [
    { engine: "postgres", sync_status: "running", access_level: "sql" },
  ];
  await page.goto("/");
  await expect(page.locator('main [aria-current="step"]')).toContainText(
    "Explore available data",
  );
  state.data.files = [{ status: "ready", table_id: "t1" }];
  state.data["data-sources"] = [
    { engine: "files", access_level: "query_builder" },
  ];
  await page.goto("/");
  await expect(page.locator('main [aria-current="step"]')).toContainText(
    "Create your first Question",
  );
  await expect(link(page, "/questions/new")).toBeVisible();
  await expect(link(page, "/questions/sql")).toHaveCount(0);
  state.data.questions = questions;
  await page.reload();
  await expect(page.locator('main [aria-current="step"]')).toContainText(
    "Create a Dashboard",
  );
  await expect(link(page, "/questions/q0")).toBeVisible();
});
test("admin actions, resource links, dark theme, 1280 and localization", async ({
  page,
}) => {
  const state = await prepare(page, "admin");
  await page.goto("/");
  await populated(page);
  for (const path of [
    "/questions/new",
    "/questions/sql",
    "/data",
    "/files/import",
    "/admin/sources/new",
    "/dashboards/new",
  ])
    await expect(link(page, path)).toBeVisible();
  expect(state.calls.collections).toBe(1);
  expect(state.calls["data-sources"]).toBe(1);
  await expect(page.locator("tbody tr").first()).toHaveCSS("height", "40px");
  await expect(link(page, "/questions/q0")).toHaveAttribute(
    "title",
    questions[0].name,
  );
  await shot(page, "admin");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveClass(/dark/);
  await shot(page, "dark");
  await page.emulateMedia({ colorScheme: "light" });
  await page.setViewportSize({ width: 1280, height: 800 });
  await shot(page, "desktop-1280");
  for (const lang of ["uz", "ru"] as const) {
    state.locale = lang;
    await page.reload();
    await populated(page);
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    await shot(page, lang);
  }
  for (const path of [
    "/questions/q0",
    "/collections/c0",
    "/dashboards/d0",
    "/questions/sql",
  ]) {
    const anchor = link(page, path);
    await anchor.focus();
    await expect(anchor).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(path);
    await page.goBack();
    await populated(page);
  }
});
test("analyst actions follow resource grants", async ({ page }) => {
  const state = await prepare(page, "analyst");
  await page.goto("/");
  await populated(page);
  await expect(link(page, "/questions/sql")).toBeVisible();
  await expect(link(page, "/admin/sources/new")).toHaveCount(0);
  await shot(page, "analyst");
  state.data["data-sources"] = [
    { access_level: "query_builder", engine: "mysql" },
  ];
  await page.reload();
  await expect(link(page, "/questions/new")).toBeVisible();
  await expect(link(page, "/questions/sql")).toHaveCount(0);
  expect(state.calls.files).toBeUndefined();
});
test("viewer refreshes access and cannot see author actions", async ({
  page,
}) => {
  const state = await prepare(page, "viewer", true);
  state.data.collections = [
    { id: "root", is_personal: true, parent_id: null, name: "Personal" },
  ];
  await page.goto("/");
  await expect(
    page.getByText("No analytical content shared yet"),
  ).toBeVisible();
  await shot(page, "viewer-empty");
  Object.assign(state.data, { collections: folders, questions, dashboards });
  await page.getByRole("button", { name: "Refresh access" }).click();
  await populated(page);
  await expect(page.locator("main nav")).toHaveCount(0);
  await expect(
    page.locator(
      'a[href="/data"],a[href="/files"],a[href="/admin"],a[href$="/new"]',
    ),
  ).toHaveCount(0);
  expect(state.calls.files).toBeUndefined();
  expect(state.calls["data-sources"]).toBeUndefined();
  await shot(page, "viewer");
});
test("independent loading, partial failure and section retry", async ({
  page,
}) => {
  const state = await prepare(page, "admin");
  let release!: () => void;
  const wait = new Promise<void>((resolve) => (release = resolve));
  let finish!: () => void;
  state.delay.questions = new Promise<void>((resolve) => (finish = resolve));
  for (const key of ["dashboards", "collections", "data-sources", "files"])
    state.delay[key] = wait;
  await page.goto("/");
  await expect(page.locator("main section[aria-busy=true]")).toHaveCount(3);
  await expect(
    page.getByRole("button", { name: "Search", exact: true }),
  ).toBeEnabled();
  await shot(page, "loading");
  release();
  await expect(link(page, "/dashboards/d0")).toBeVisible();
  await expect(page.locator("main section[aria-busy=true]")).toHaveCount(1);
  state.errors.questions = 503;
  finish();
  await expect(page.getByText(/req-home-questions/)).toBeVisible();
  await expect(page.getByText("internal detail")).toHaveCount(0);
  await shot(page, "partial");
  delete state.errors.questions;
  await page
    .locator("main")
    .getByRole("button", { name: "Retry", exact: true })
    .click();
  await populated(page);
  expect(state.calls.dashboards).toBe(1);
  expect(state.calls.questions).toBe(2);
  await shot(page, "recovery");
});
test("total failure and forbidden data never imply an empty workspace", async ({
  page,
}) => {
  const state = await prepare(page, "admin", true);
  for (const key of [
    "dashboards",
    "collections",
    "data-sources",
    "files",
    "questions",
  ])
    state.errors[key] = 503;
  await page.goto("/");
  await expect(page.getByText("Could not load the workspace.")).toBeVisible();
  await expect(page.getByText("No sources connected")).toHaveCount(0);
  await shot(page, "unavailable");
  state.errors = { files: 403 };
  await page.getByText("Retry failed sections").click();
  await expect(page.getByText(/Files · Access denied/)).toBeVisible();
  await expect(page.getByText("No sources connected")).toHaveCount(0);
  await expect(page.getByText("No saved questions yet")).toBeVisible();
});
