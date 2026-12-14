import { test, expect, type Page } from "@playwright/test";
import type { Role } from "../src/shared/api";
import { user } from "../src/test-user";

const collections = [
  {
    id: "personal",
    name: "Dilshod",
    is_personal: true,
    parent_id: null,
    level: "edit",
  },
  { id: "sales", name: "Sales & Distribution", parent_id: null, level: "view" },
  {
    id: "production",
    name: "Ishlab chiqarish va ta’minot bo‘limi",
    parent_id: null,
    level: "view",
  },
  {
    id: "finance",
    name: "Финансовая аналитика Q1–Q2",
    parent_id: null,
    level: "view",
  },
  { id: "reports", name: "Reports", parent_id: "finance", level: "view" },
];
async function prepare(page: Page, role: Role) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  const identity = {
    ...user,
    role,
    locale: "en",
    full_name: "Dilshod Karimov",
  };
  await page.route("**/api/v1/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.slice(7);
    if (path === "/setup/status")
      return route.fulfill({ json: { needs_setup: false } });
    if (path === "/me") {
      if (request.method() === "PATCH")
        identity.locale = request.postDataJSON().locale;
      return route.fulfill({ json: identity });
    }
    if (path === "/auth/logout") return route.fulfill({ status: 204 });
    if (path === "/collections") return route.fulfill({ json: collections });
    if (path.startsWith("/collections/")) {
      const row = collections.find(
        (item) => path === "/collections/" + item.id,
      );
      if (row)
        return route.fulfill({
          json: {
            ...row,
            collections: collections.filter(
              (item) => item.parent_id === row.id,
            ),
            questions: [],
            dashboards: [],
          },
        });
    }
    if (path === "/data-sources")
      return route.fulfill({
        json: [{ access_level: role === "admin" ? "sql" : "query_builder" }],
      });
    if (path === "/search") {
      const q = url.searchParams.get("q");
      if (q === "offline") return route.fulfill({ status: 503 });
      return route.fulfill({
        json:
          q === "sales"
            ? [
                {
                  name: "Regional Sales Performance — H1 2026",
                  type: "question",
                  id: "regional",
                  collection_id: "sales",
                },
                {
                  name: "Sales & Distribution",
                  type: "collection",
                  id: "sales",
                  collection_id: null,
                },
                {
                  name: "Monthly sales",
                  type: "dashboard",
                  id: "monthly",
                  collection_id: "reports",
                },
              ]
            : [],
      });
    }
    return route.fulfill({ status: 404 });
  });
}
const shot = async (page: Page, name: string) => {
  await page.evaluate(() => document.fonts.ready);
  await page.mouse.move(0, 0);
  await page.screenshot({
    path: "test-results/app-shell/" + name + ".png",
    animations: "disabled",
  });
};
test("admin navigation, search, preferences and logout", async ({ page }) => {
  test.setTimeout(60000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await prepare(page, "admin");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const link = (name: string) => page.getByRole("link", { name, exact: true });
  await page.goto("/collections/sales");
  await expect(
    page.getByRole("heading", { name: "Sales & Distribution" }),
  ).toBeVisible({ timeout: 20000 });
  await expect(page.locator("aside")).toHaveCSS("width", "232px");
  await expect(page.getByRole("banner")).toHaveCSS("height", "52px");
  await expect(link("Administration")).toBeVisible();
  await shot(page, "admin-light");
  await button("Финансовая аналитика Q1–Q2").click();
  await link("Reports").click();
  await expect(page.getByRole("banner")).toContainText("Reports");
  await button("Collapse sidebar").click();
  await page.reload();
  await expect(page.locator("aside")).toHaveCSS("width", "56px");
  await expect(page.getByRole("banner")).toContainText("Reports");
  await shot(page, "collapsed");
  await button("Collections").click();
  await expect(link("Reports")).toBeVisible();
  await link("Home").click();
  await button("New").click();
  await expect(page.getByRole("menuitem")).toHaveCount(6);
  await shot(page, "new-menu");
  await page.keyboard.press("Escape");
  await button("Dilshod Karimov").click();
  await expect(button("System")).toBeVisible();
  await shot(page, "user-menu");
  await button("Русский").click();
  await expect(button("Тёмная")).toBeVisible();
  await button("O‘zbekcha").click();
  await expect(button("Yorug‘")).toBeVisible();
  await button("English").click();
  await expect(button("Dark")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Control+k");
  const input = page.getByRole("combobox");
  await expect(input).toBeFocused();
  await input.fill("missing");
  await button("Clear search").click();
  await input.fill("offline");
  await expect(button("Retry")).toBeVisible();
  await input.fill("sales");
  await expect(page.getByRole("option")).toHaveCount(3);
  await shot(page, "search");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/collections/sales");
  await page.keyboard.press("Meta+k");
  await expect(input).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(button("Search")).toBeFocused();
  await page.setViewportSize({ width: 1280, height: 900 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    1280,
  );
  await shot(page, "desktop-1280");
  await page.setViewportSize({ width: 1440, height: 900 });
  await button("Dilshod Karimov").click();
  await button("Dark").click();
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(
    page.getByRole("heading", { name: "Sales & Distribution" }),
  ).toBeVisible();
  await shot(page, "expanded-dark");
  await button("Dilshod Karimov").click();
  await button("Sign out of all sessions").click();
  await expect(page).toHaveURL("/login");
  await expect(page.locator("aside")).toHaveCount(0);
  expect(errors).toEqual([]);
});

for (const role of ["analyst", "viewer"] as const) {
  test(role + " navigation follows grants", async ({ page }) => {
    await prepare(page, role);
    await page.goto(role === "viewer" ? "/dashboards" : "/questions");
    await expect(
      page.locator("aside").getByText("Sales & Distribution"),
    ).toBeVisible();
    await expect(page.locator("aside").getByText("Questions")).toBeVisible();
    await expect(page.getByText("Administration")).toHaveCount(0);
    await shot(page, role + "-light");
    const create = page.getByRole("button", { name: "New", exact: true });
    if (role === "viewer") {
      await expect(create).toHaveCount(0);
      await expect(page.getByText("Data Explorer")).toHaveCount(0);
      await expect(page.getByText("Files")).toHaveCount(0);
      await page.goto("/questions/new");
      await expect(page.getByRole("alert")).toHaveText("Access denied.");
    } else {
      await create.click();
      await expect(
        page.getByRole("menuitem", { name: /Visual Question/ }),
      ).toBeVisible();
      await expect(
        page.getByRole("menuitem", { name: /SQL Question/ }),
      ).toHaveCount(0);
      await expect(
        page.getByRole("menuitem", { name: /Connect Database/ }),
      ).toHaveCount(0);
      await page.keyboard.press("Escape");
    }
    await page.goto("/admin");
    await expect(page.getByRole("alert")).toHaveText("Access denied.");
  });
}
test("empty, restricted and recoverable collection states", async ({
  page,
}) => {
  await prepare(page, "analyst");
  let status = 503;
  await page.route("**/api/v1/collections", (route) =>
    route.fulfill({ status, json: [] }),
  );
  await page.goto("/");
  const sidebar = page.locator("aside");
  await expect(sidebar.getByRole("alert")).toContainText("Could not load data");
  status = 200;
  await sidebar.getByRole("button", { name: "Retry" }).click();
  await expect(sidebar.getByText("No collections")).toBeVisible();
  await expect(sidebar.getByLabel("New collection")).toHaveCount(0);
  status = 403;
  await page.reload();
  await expect(sidebar.getByRole("alert")).toHaveText("Access denied.");
  await expect(sidebar.getByLabel("New collection")).toHaveCount(0);
});

test("sidebar scroll keeps header and admin footer visible", async ({
  page,
}) => {
  await prepare(page, "admin");
  await page.route("**/api/v1/collections", (route) =>
    route.fulfill({
      json: Array.from({ length: 80 }, (_, i) => ({
        ...collections[1],
        id: String(i),
        name: "Collection " + i,
      })),
    }),
  );
  await page.route("**/api/v1/collections/79", (route) =>
    route.fulfill({
      json: {
        ...collections[1],
        id: "79",
        name: "Collection 79",
        collections: [],
        questions: [],
        dashboards: [],
      },
    }),
  );
  await page.goto("/");
  await page
    .getByRole("link", { name: "Collection 79" })
    .scrollIntoViewIfNeeded();
  await expect(
    page.getByRole("button", { name: "Collapse sidebar" }),
  ).toBeInViewport();
  await expect(
    page.getByRole("link", { name: "Administration" }),
  ).toBeInViewport();
  await page.getByRole("link", { name: "Collection 79" }).click();
  await expect(
    page.getByRole("heading", { name: "Collection 79" }),
  ).toBeVisible();
});
