import { expect, test, type Page } from "@playwright/test";
import { user } from "../src/test-user";

test.use({ viewport: { width: 1440, height: 900 } });
const identity = { ...user, locale: "en", role: "admin" };
async function shot(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "test-results/auth/" + name + ".png",
    fullPage: true,
    animations: "disabled",
  });
}
test.beforeEach(async ({ page }) => {
  await page.route("**/api/v1/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith("/setup/status"))
      return route.fulfill({ json: { needs_setup: false } });
    if (path.endsWith("/me") || path.endsWith("/refresh"))
      return route.fulfill({ status: 401 });
    if (path.endsWith("/login"))
      return route.fulfill({ json: { user: identity } });
    return route.fulfill({ json: [] });
  });
});
async function english(page: Page) {
  await page.getByRole("button", { name: "English" }).click();
  await expect(page.locator("#email")).toBeVisible({ timeout: 15000 });
}
async function fill(page: Page, setup = false) {
  if (setup) {
    await page.locator("#organization_name").fill("Example");
    await page.locator("#full_name").fill("Example Admin");
  }
  await page.locator("#email").fill(user.email);
  const value = crypto.randomUUID();
  await page.locator("#password").fill(value);
  if (setup) await page.locator("#confirm").fill(value);
}
test("keyboard, visibility, persisted locales and login validation", async ({
  page,
}) => {
  await page.goto("/login");
  await english(page);
  await shot(page, "login-light");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveClass(/dark/);
  await shot(page, "login-dark");
  await page.emulateMedia({ colorScheme: "light" });
  await page.locator("#email").fill("invalid");
  await page.keyboard.press("Tab");
  await expect(page.locator("#password")).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.locator("#password")).toHaveAttribute("type", "text");
  await page.keyboard.press("Enter");
  await expect(page.locator("#password")).toHaveAttribute("type", "password");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("alert")).toHaveCount(2);
  await shot(page, "login-validation");
  await page.getByText("Русский").click();
  await page.reload();
  await expect(page.getByRole("heading")).toHaveText("Вход в Smaug");
  await page.setViewportSize({ width: 1280, height: 800 });
  await shot(page, "login-1280");
});
test("one pending login, generic credentials, rate limits and safe return", async ({
  page,
}) => {
  let calls = 0;
  let release!: () => void;
  const pending = new Promise<void>((done) => (release = done));
  await page.route("**/auth/login", async (route) => {
    calls++;
    if (calls === 1) {
      await pending;
      return route.fulfill({
        status: 401,
        json: { error: { message: "private detail" } },
      });
    }
    if (calls === 2) return route.fulfill({ status: 429 });
    if (calls === 3)
      return route.fulfill({ status: 429, headers: { "Retry-After": "4" } });
    return route.fulfill({ json: { user: identity } });
  });
  await page.goto("/questions?view=mine#saved");
  await english(page);
  await fill(page);
  const submit = page.locator("button[type=submit]");
  await submit.click();
  await expect(submit).toBeDisabled();
  await page.keyboard.press("Enter");
  await shot(page, "login-loading");
  expect(calls).toBe(1);
  release();
  await expect(page.getByRole("alert")).toContainText(
    "Invalid email or password",
  );
  await expect(page.getByText("private detail")).toHaveCount(0);
  await shot(page, "invalid-credentials");
  await submit.click();
  await expect(page.getByRole("alert")).toContainText("Too many");
  await expect(submit).toBeEnabled();
  await submit.click();
  await expect(submit).toHaveText(/Try again in/);
  await shot(page, "rate-limit");
  await expect(submit).toBeEnabled({ timeout: 7000 });
  await submit.click();
  await expect(page).toHaveURL("/questions?view=mine#saved");
});
test("setup constraints, safe 422, server failure, retry and immediate session", async ({
  page,
}) => {
  await page.route("**/setup/status", (r) =>
    r.fulfill({ json: { needs_setup: true } }),
  );
  let calls = 0;
  await page.route("**/v1/setup", (r) => {
    expect(Object.keys(r.request().postDataJSON()).sort()).toEqual([
      "email",
      "full_name",
      "organization_name",
      "password",
    ]);
    calls++;
    if (calls === 1)
      return r.fulfill({
        status: 422,
        json: {
          error: {
            details: {
              errors: [
                {
                  loc: ["body", "full_name"],
                  msg: "private",
                  type: "value_error",
                },
              ],
            },
          },
        },
      });
    if (calls === 2)
      return r.fulfill({
        status: 500,
        headers: { "X-Request-ID": "sample-id" },
      });
    return r.fulfill({ status: 201, json: { user: identity } });
  });
  await page.goto("/");
  await english(page);
  await shot(page, "setup");
  const submit = page.locator("button[type=submit]");
  await page.locator("#password").fill("x");
  await page.locator("#confirm").fill("y");
  await submit.click();
  await expect(page.getByText("Passwords do not match.")).toBeVisible();
  await expect(page.locator("#password")).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await shot(page, "setup-validation");
  await page.setViewportSize({ width: 390, height: 640 });
  await page.getByText("Русский").click();
  await shot(page, "setup-ru");
  await page.getByText("O‘zbekcha").click();
  await shot(page, "setup-uz");
  await page.setViewportSize({ width: 1440, height: 900 });
  await english(page);
  await fill(page, true);
  await submit.click();
  await expect(page.getByText("The server rejected this value.")).toBeVisible();
  await submit.click();
  await expect(page.getByText(/sample-id/)).toBeVisible();
  await shot(page, "setup-failure");
  await submit.click();
  await expect(
    page.getByRole("heading", { name: "Welcome to Smaug" }),
  ).toBeVisible();
});
test("concurrent setup rechecks installation before redirect", async ({
  page,
}) => {
  let checks = 0;
  await page.route("**/setup/status", (r) =>
    r.fulfill({ json: { needs_setup: ++checks === 1 } }),
  );
  await page.route("**/v1/setup", (r) => r.fulfill({ status: 403 }));
  await page.goto("/setup");
  await english(page);
  await fill(page, true);
  await page.locator("button[type=submit]").click();
  await expect(page).toHaveURL("/login");
  await expect(page.getByRole("alert")).toContainText("already configured");
  expect(checks).toBe(2);
});
test("offline bootstrap, recovery and expiration preserve protected path", async ({
  page,
}) => {
  let release!: () => void;
  const pending = new Promise<void>((done) => (release = done));
  await page.route(
    "**/setup/status",
    async (r) => {
      await pending;
      await r.abort("failed");
    },
    { times: 1 },
  );
  let restore!: () => void;
  const restoring = new Promise<void>((resolve) => (restore = resolve));
  await page.route("**/me", async (r) => {
    await restoring;
    await r.fulfill({ json: identity });
  });
  await page.route("**/collections", (r) => r.fulfill({ status: 401 }), {
    times: 1,
  });
  await page.goto("/dashboards");
  await page.getByText("English").click();
  await expect(page.getByText("Initializing Smaug…")).toBeVisible();
  await shot(page, "initialization");
  release();
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page).toHaveURL("/dashboards");
  await shot(page, "backend-unavailable");
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(page.getByText("Restoring your session…")).toBeVisible();
  await expect(page.locator("aside")).toHaveCount(0);
  await shot(page, "restoration");
  restore();
  await expect(page.getByRole("alert")).toContainText("Session expired");
  await shot(page, "session-expired");
  await fill(page);
  await page.locator("button[type=submit]").click();
  await expect(page).toHaveURL("/dashboards");
});
