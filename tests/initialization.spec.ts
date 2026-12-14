import { expect, test } from "@playwright/test";
import { user } from "../src/test-user";

test.beforeEach(async ({ page }) => {
  await page.route(
    /\/api\/v1\/(collections|data-sources|questions|dashboards)$/,
    (route) => route.fulfill({ json: [] }),
  );
});

test("renders both routes and navigates home", async ({ page }) => {
  await page.route("**/api/v1/setup/status", (route) =>
    route.fulfill({ json: { needs_setup: false } }),
  );
  await page.route("**/api/v1/me", (route) => route.fulfill({ json: user }));
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  await page.goto("/unknown");
  await expect(
    page.getByRole("heading", { name: "Sahifa topilmadi" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Bosh sahifaga qaytish" }).click();
  await expect(
    page.getByRole("heading", { name: "Bosh sahifa" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Saqlangan savollar" }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("restores HttpOnly cookies on reload and redirects when they expire", async ({
  page,
  context,
  baseURL,
}) => {
  await page.route("**/api/v1/setup/status", (route) =>
    route.fulfill({ json: { needs_setup: false } }),
  );
  await page.route("**/api/v1/me", async (route) => {
    const cookie = await route.request().headerValue("cookie");
    if (cookie?.includes("access_token=fixture"))
      return route.fulfill({ json: user });
    return route.fulfill({ status: 401 });
  });
  let attempts = 0;
  await page.route("**/api/v1/auth/refresh", (route) => {
    attempts++;
    return route.fulfill({ status: 401 });
  });
  await context.addCookies([
    {
      name: "access_token",
      value: "fixture",
      url: baseURL!,
      httpOnly: true,
      sameSite: "Strict",
    },
  ]);
  await page.goto("/login");
  await expect(page).toHaveURL("/");
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Bosh sahifa" }),
  ).toBeVisible();
  expect(await page.evaluate(() => document.cookie)).not.toContain(
    "access_token",
  );
  await context.clearCookies();
  await page.reload();
  await expect(page).toHaveURL("/login");
  await expect(
    page.getByRole("heading", { name: "Smaug’ga kirish" }),
  ).toBeVisible();
  expect(attempts).toBe(1);
});
