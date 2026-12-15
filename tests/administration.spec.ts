import { expect, test, type Page } from "@playwright/test";
import { user } from "../src/test-user";

const identity = {
  ...user,
  id: "c1be9630-2298-4ad9-a223-620739f55e6d",
  full_name: "Example Admin",
  locale: "en",
  role: "admin",
};
const viewer = {
  ...identity,
  id: "610b6530-2298-4ad9-a223-620739f55e6d",
  full_name: "Example Viewer",
  email: "viewer@example.test",
  role: "viewer",
  is_active: false,
};
async function fixtures(page: Page, role = "admin") {
  const calls: string[] = [];
  await page.route("**/api/v1/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    calls.push(path);
    if (path.endsWith("/setup/status"))
      return route.fulfill({ json: { needs_setup: false } });
    if (path.endsWith("/me"))
      return route.fulfill({ json: { ...identity, role } });
    if (path.endsWith("/users"))
      return route.fulfill({ json: [identity, viewer] });
    if (path.endsWith("/users/" + identity.id))
      return route.fulfill({ json: identity });
    return route.fulfill({ json: [] });
  });
  return calls;
}

test("filters the users list and protects the active administrator", async ({
  page,
}) => {
  await fixtures(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/users$/);
  await expect(
    page.getByRole("link", { name: "Example Viewer" }),
  ).toBeVisible();
  await page.getByRole("combobox", { name: "Status" }).selectOption("inactive");
  await expect(
    page.getByRole("link", { name: "Example Admin", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("textbox", { name: "Search" }).fill("missing");
  await expect(page.getByText("No matching records")).toBeVisible();
  await page.getByRole("textbox", { name: "Search" }).clear();
  await page.getByRole("combobox", { name: "Status" }).selectOption("");
  if (process.env.SMAUG_PRODUCTION_CHECK === "1") {
    const scripts = await page.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .map((entry) => new URL(entry.name).pathname)
        .filter((path) => path.startsWith("/assets/") && path.endsWith(".js")),
    );
    expect(scripts.length).toBeGreaterThan(0);
    expect(
      scripts.filter((path) =>
        /echarts|editor|monaco|dashboard-builder/i.test(path),
      ),
    ).toEqual([]);
  }
  await page.screenshot({
    animations: "disabled",
    path: "test-results/administration/users.png",
  });
  await page.getByRole("link", { name: "Example Admin", exact: true }).click();
  await expect(page.getByRole("button", { name: "Deactivate" })).toBeDisabled();
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await expect(page.getByRole("option", { name: "Viewer" })).toBeDisabled();
  await page.screenshot({
    animations: "disabled",
    path: "test-results/administration/protected-admin.png",
  });
});

for (const role of ["analyst", "viewer"]) {
  test(
    role + " cannot request administrative data via a direct route",
    async ({ page }) => {
      const calls = await fixtures(page, role);
      await page.goto("/admin/groups");
      await expect(
        page.getByRole("alert").filter({ hasText: /access|permission/i }),
      ).toBeVisible();
      expect(calls.some((path) => /\/(users|groups)$/.test(path))).toBe(false);
    },
  );
}

test("creates a user after validating the password and keeps credentials out of browser storage", async ({
  page,
}) => {
  await fixtures(page);
  let accounts = [identity, viewer];
  let posts = 0;
  await page.route("**/api/v1/users?*", async (route) =>
    route.fulfill({ json: accounts }),
  );
  await page.route("**/api/v1/users", async (route) => {
    if (route.request().method() !== "POST")
      return route.fulfill({ json: accounts });
    posts += 1;
    const { full_name, email, role } = route.request().postDataJSON();
    const created = {
      ...viewer,
      full_name,
      email,
      role,
      is_active: true,
      id: crypto.randomUUID(),
    };
    accounts = [...accounts, created];
    return route.fulfill({ status: 201, json: created });
  });
  await page.goto("/admin/users");
  await page.getByRole("button", { name: "Create user" }).click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Full name").fill("Example Analyst");
  await form.getByLabel("Email address").fill("analyst@example.test");
  await form.getByLabel("Role").selectOption("analyst");
  await form.getByLabel("Password", { exact: true }).fill("short");
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form.getByRole("alert")).toHaveText(
    "Enter 10 to 128 characters",
  );
  expect(posts).toBe(0);
  await page.screenshot({
    animations: "disabled",
    path: "test-results/administration/create-validation.png",
  });
  const password = crypto.randomUUID();
  await form.getByLabel("Password", { exact: true }).fill(password);
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Example Analyst" }),
  ).toBeVisible();
  expect(posts).toBe(1);
  expect(
    await page.evaluate(() => JSON.stringify([localStorage, sessionStorage])),
  ).not.toContain(password);
});

test("adds selected group members and retries only the failed member", async ({
  page,
}) => {
  await fixtures(page);
  const id = "83f47cdf-4fd0-4d36-ae3a-ac5b06100612";
  const group = { id, name: "Reporting", created_at: identity.created_at };
  const other = {
    ...viewer,
    id: "c4047a87-c93d-41bc-8549-377618b7b0b4",
    full_name: "Second Viewer",
    email: "second@example.test",
  };
  let members = [identity];
  let fail = true;
  await page.route("**/api/v1/users?*", (route) =>
    route.fulfill({ json: [identity, viewer, other] }),
  );
  await page.route("**/api/v1/groups/" + id, (route) =>
    route.fulfill({ json: { ...group, members } }),
  );
  await page.route("**/api/v1/groups/" + id + "/members", async (route) => {
    const target = route.request().postDataJSON().user_id;
    if (target === other.id && fail) return route.fulfill({ status: 409 });
    members = [...members, target === viewer.id ? viewer : other];
    return route.fulfill({ status: 204 });
  });
  await page.goto("/admin/groups/" + id);
  await expect(page.getByRole("heading", { name: group.name })).toBeVisible();
  await page.getByRole("button", { name: "Add members" }).click();
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByRole("checkbox", { name: /Example Admin/ }),
  ).toHaveCount(0);
  await dialog.getByRole("checkbox", { name: /Example Viewer/ }).check();
  await dialog.getByRole("checkbox", { name: /Second Viewer/ }).check();
  await dialog.getByRole("button", { name: "Add members" }).click();
  await expect(dialog.getByRole("alert")).toContainText(other.full_name);
  await expect(
    dialog.getByRole("checkbox", { name: /Example Viewer/ }),
  ).toHaveCount(0);
  await page.screenshot({
    animations: "disabled",
    path: "test-results/administration/membership-partial.png",
  });
  fail = false;
  await dialog.getByRole("button", { name: "Add members" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Second Viewer/ })).toBeVisible();
  expect(members.map((member) => member.id)).toEqual([
    identity.id,
    viewer.id,
    other.id,
  ]);
});

for (const [locale, heading] of [
  ["uz", "Foydalanuvchilar"],
  ["ru", "Пользователи"],
] as const) {
  test("renders the 1280px dark users table in " + locale, async ({ page }) => {
    await fixtures(page);
    await page.route("**/api/v1/me", (route) =>
      route.fulfill({ json: { ...identity, locale } }),
    );
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/admin/users");
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
    await expect(page.locator("html")).toHaveClass(/dark/);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      animations: "disabled",
      path: "test-results/administration/users-dark-" + locale + ".png",
    });
  });
}

test("updates the authenticated account name and language", async ({
  page,
}) => {
  await fixtures(page, "viewer");
  await page.route("**/api/v1/me", (route) => {
    if (route.request().method() === "PATCH") {
      return route.fulfill({
        json: {
          ...identity,
          role: "viewer",
          ...route.request().postDataJSON(),
        },
      });
    }
    return route.fulfill({ json: { ...identity, role: "viewer" } });
  });
  await page.goto("/profile");
  await page.getByLabel("Full name").fill("Example Reader");
  await page.getByRole("combobox", { name: "Language" }).selectOption("ru");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
  await expect(page.getByLabel("Полное имя")).toHaveValue("Example Reader");
  await page.screenshot({
    animations: "disabled",
    path: "test-results/administration/account-settings.png",
  });
});
