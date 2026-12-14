import { expect, test, type Page } from "@playwright/test";
import { user } from "../src/test-user";
import type { CollectionOut, Role } from "../src/shared/api";

const root = "12345678-1234-1234-1234-123456789ab1";
const child = "12345678-1234-1234-1234-123456789ab2";
const personal = "12345678-1234-1234-1234-123456789ab3";
const newId = "12345678-1234-1234-1234-123456789ab4";
const other = "12345678-1234-1234-1234-123456789ab5";
const collection = (
  id: string,
  name: string,
  parent_id: string | null = null,
  is_personal = false,
): CollectionOut => ({
  id,
  name,
  parent_id,
  is_personal,
  owner_id: user.id,
  level: "edit",
  created_at: "2026-12-12T08:00:00Z",
});

async function prepare(page: Page, role: Role = "admin", locale = "en") {
  const state = {
    items: [
      collection(root, "Sales"),
      collection(child, "Regional", root),
      collection(personal, "Private", null, true),
      collection(other, "Operations"),
    ],
    listStatus: 200,
    detailStatus: 200,
    permissionsStatus: 200,
    level: "view",
    questionCollection: root,
    dashboardCollection: root,
    logs: [] as unknown[],
  };
  await page.route("**/api/v1/**", async (route) => {
    const path = new URL(route.request().url()).pathname.slice(8);
    const method = route.request().method();
    if (path === "setup/status")
      return route.fulfill({ json: { needs_setup: false } });
    if (path === "me")
      return route.fulfill({ json: { ...user, role, locale } });
    if (path === "data-sources")
      return route.fulfill({
        json: [{ id: "source", name: "Warehouse", access_level: "sql" }],
      });
    if (path === "groups")
      return route.fulfill({ json: [{ id: "finance", name: "Finance" }] });
    if (path === "collections" && method === "POST") {
      const body = route.request().postDataJSON();
      state.logs.push(body);
      const row = collection(newId, body.name, body.parent_id);
      state.items.push(row);
      return route.fulfill({ status: 201, json: row });
    }
    if (path === "collections")
      return route.fulfill({ status: state.listStatus, json: state.items });
    if (path.endsWith("/permissions")) {
      if (method === "PUT") {
        const body = route.request().postDataJSON();
        state.logs.push(body);
        if (state.permissionsStatus !== 200)
          return route.fulfill({ status: state.permissionsStatus, json: {} });
        state.level = body.permissions[0]?.level ?? "none";
      }
      return route.fulfill({
        json:
          state.level === "none"
            ? []
            : [
                {
                  group_id: "finance",
                  group_name: "Finance",
                  level: state.level,
                },
              ],
      });
    }
    if (path === "questions/question") {
      if (method === "PATCH") {
        const body = route.request().postDataJSON();
        state.logs.push(body);
        state.questionCollection = body.collection_id;
      }
      return route.fulfill({
        json: {
          id: "question",
          name: "Revenue question",
          collection_id: state.questionCollection,
          can_edit: true,
          mode: "builder",
          viz_type: "bar",
          viz_settings: {},
        },
      });
    }
    if (path === "dashboards/dashboard" && method === "PATCH") {
      const body = route.request().postDataJSON();
      state.logs.push(body);
      state.dashboardCollection = body.collection_id;
      return route.fulfill({
        json: {
          id: "dashboard",
          name: "Revenue dashboard",
          collection_id: state.dashboardCollection,
        },
      });
    }
    if (path.startsWith("collections/")) {
      const id = path.split("/")[1];
      const row = state.items.find((item) => item.id === id);
      if (!row || state.detailStatus !== 200)
        return route.fulfill({
          status: row ? state.detailStatus : 404,
          json: {},
        });
      if (method === "PATCH") {
        const body = route.request().postDataJSON();
        state.logs.push(body);
        Object.assign(row, body);
        return route.fulfill({ json: row });
      }
      if (method === "DELETE") {
        if (id === root || state.items.some((item) => item.parent_id === id))
          return route.fulfill({ status: 409, json: {} });
        state.items = state.items.filter((item) => item.id !== id);
        return route.fulfill({ status: 204 });
      }
      return route.fulfill({
        json: {
          ...row,
          collections: state.items.filter((item) => item.parent_id === id),
          questions:
            id === state.questionCollection
              ? [
                  {
                    id: "question",
                    name: "Revenue question",
                    viz_type: "bar",
                    updated_at: "2026-12-12T08:00:00Z",
                  },
                ]
              : [],
          dashboards:
            id === state.dashboardCollection
              ? [
                  {
                    id: "dashboard",
                    name: "Revenue dashboard",
                    updated_at: "2026-12-12T08:00:00Z",
                  },
                ]
              : [],
        },
      });
    }
    return route.fulfill({ json: [] });
  });
  return state;
}
const main = (page: Page) => page.getByRole("main");
const menu = (page: Page) =>
  main(page).getByRole("button", { name: "Collection actions" }).first();
const shot = (page: Page, name: string) =>
  page.screenshot({
    path: "test-results/collections/" + name + ".png",
    animations: "disabled",
  });

test.use({ viewport: { width: 1440, height: 900 } });
test("browse nested collections, mixed content, personal and contextual creation", async ({
  page,
}) => {
  await prepare(page);
  await page.goto("/collections");
  await expect(main(page).getByRole("link", { name: "Sales" })).toBeVisible();
  await shot(page, "overview");
  await main(page).getByRole("link", { name: "Sales" }).click();
  await expect(
    main(page).getByRole("link", { name: "Regional", exact: true }),
  ).toBeVisible();
  await expect(
    main(page).getByRole("link", { name: "Revenue question" }),
  ).toHaveAttribute("href", "/questions/question");
  await expect(
    main(page).getByRole("link", { name: "Revenue dashboard" }),
  ).toHaveAttribute("href", "/dashboards/dashboard");
  await shot(page, "mixed-content");
  await main(page).getByRole("button", { name: "New", exact: true }).click();
  await expect(
    page.getByRole("menuitem", { name: "Visual Question" }),
  ).toHaveAttribute("href", "/questions/new?collection=" + root);
  await expect(
    page.getByRole("menuitem", { name: "SQL Question" }),
  ).toHaveAttribute("href", "/questions/sql?collection=" + root);
  await shot(page, "context-new");
  await page.keyboard.press("Escape");
  await main(page)
    .getByRole("combobox", { name: "Type" })
    .selectOption("question");
  await expect(
    main(page).getByRole("link", { name: "Revenue dashboard" }),
  ).toHaveCount(0);
  await shot(page, "filtered");
  await main(page).getByRole("button", { name: "Clear filters" }).click();
  await main(page).getByRole("link", { name: "Regional", exact: true }).click();
  await expect(
    page.locator("aside").getByRole("link", { name: "Regional", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await expect(
    page
      .getByRole("navigation", { name: "Breadcrumbs" })
      .getByRole("link", { name: "Sales" }),
  ).toBeVisible();
  await shot(page, "nested");
  await page.goto("/collections/" + personal);
  await expect(
    main(page).getByRole("heading", { name: "Personal" }),
  ).toBeVisible();
  await shot(page, "personal");
});

test("create, rename, move and delete an empty collection", async ({
  page,
}) => {
  const state = await prepare(page);
  await page.goto("/collections/new");
  await expect(page.getByRole("dialog")).toBeVisible();
  await shot(page, "create");
  await page.getByRole("dialog").getByLabel("Name").fill("New reports");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page).toHaveURL("/collections/" + newId);
  await expect(
    main(page).getByRole("heading", { name: "New reports" }),
  ).toBeVisible();
  expect(state.logs[0]).toEqual({ name: "New reports", parent_id: null });
  await menu(page).click();
  await page.getByRole("menuitem", { name: "Rename collection" }).click();
  await page.getByRole("dialog").getByLabel("Name").fill("Reports renamed");
  await shot(page, "rename");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(
    main(page).getByRole("heading", { name: "Reports renamed" }),
  ).toBeVisible();
  await menu(page).click();
  await page.getByRole("menuitem", { name: "Move collection" }).click();
  await expect(
    page.getByRole("dialog").getByRole("option", { name: "Reports renamed" }),
  ).toHaveCount(0);
  await page
    .getByRole("dialog")
    .getByRole("combobox", { name: "Collection" })
    .selectOption(other);
  await shot(page, "move");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Move collection", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toBeHidden();
  expect(state.logs[2]).toEqual({ parent_id: other });
  await menu(page).click();
  await page.getByRole("menuitem", { name: "Delete collection" }).click();
  await expect(page.getByRole("button", { name: "Cancel" })).toBeFocused();
  await shot(page, "delete");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Delete collection" })
    .click();
  await expect(page).toHaveURL("/collections/" + other);
});

test("permissions conflict and deletion dependency preserve state", async ({
  page,
}) => {
  const state = await prepare(page);
  await page.goto("/collections/" + root);
  await menu(page).click();
  await page
    .getByRole("menuitem", { name: "Permissions", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("combobox", { name: "Finance" })).toHaveValue(
    "view",
  );
  await shot(page, "permissions");
  await dialog.getByRole("combobox", { name: "Finance" }).selectOption("edit");
  await expect(dialog.getByText("Unsaved changes")).toBeVisible();
  state.permissionsStatus = 503;
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog.getByRole("alert")).toBeVisible();
  await shot(page, "permissions-error");
  state.permissionsStatus = 200;
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toBeHidden();
  expect(state.level).toBe("edit");
  await menu(page).click();
  await page.getByRole("menuitem", { name: "Delete collection" }).click();
  await dialog.getByRole("button", { name: "Delete collection" }).click();
  await expect(dialog.getByRole("alert")).toContainText("cannot be deleted");
  await shot(page, "delete-conflict");
});

test("Viewer, unavailable route, and dark localized layout", async ({
  page,
}) => {
  const state = await prepare(page, "viewer", "ru");
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/collections/" + root);
  await expect(
    main(page).getByRole("heading", { name: "Sales" }),
  ).toBeVisible();
  await expect(main(page).getByRole("button")).toHaveCount(0);
  expect(
    await main(page).evaluate(
      (element) => element.scrollWidth <= element.clientWidth,
    ),
  ).toBe(true);
  await shot(page, "viewer-dark-ru");
  state.detailStatus = 403;
  await page.reload();
  await expect(main(page).getByRole("alert")).toBeVisible();
  await shot(page, "permission-denied");
});

test("failed list supports retry", async ({ page }) => {
  const state = await prepare(page, "analyst");
  state.listStatus = 503;
  await page.goto("/collections");
  await expect(main(page).getByRole("alert")).toBeVisible();
  await shot(page, "list-error");
  state.listStatus = 200;
  await main(page).getByRole("button", { name: "Retry" }).click();
  await expect(main(page).getByRole("link", { name: "Sales" })).toBeVisible();
});

test("moves analytical content using the shared destination selector", async ({
  page,
}) => {
  const state = await prepare(page, "analyst");
  await page.goto("/collections/" + root);
  await main(page)
    .getByRole("button", { name: /Move to collection.*Revenue question/ })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByRole("combobox", { name: "Collection" })
    .selectOption(other);
  await shot(page, "move-question");
  await dialog.getByRole("button", { name: "Move to collection" }).click();
  await expect(dialog).toBeHidden();
  await main(page)
    .getByRole("button", { name: /Move to collection.*Revenue dashboard/ })
    .click();
  await dialog
    .getByRole("combobox", { name: "Collection" })
    .selectOption(other);
  await shot(page, "move-dashboard");
  await dialog.getByRole("button", { name: "Move to collection" }).click();
  await expect(dialog).toBeHidden();
  expect(state.logs).toEqual([
    { collection_id: other },
    { collection_id: other },
  ]);
  await page.goto("/collections/" + other);
  await expect(
    main(page).getByRole("link", { name: "Revenue question" }),
  ).toBeVisible();
  await expect(
    main(page).getByRole("link", { name: "Revenue dashboard" }),
  ).toBeVisible();
});

test("Analyst creates a child without a root destination", async ({ page }) => {
  const state = await prepare(page, "analyst");
  await page.goto("/collections/" + root);
  await menu(page).click();
  await page.getByRole("menuitem", { name: "New collection" }).click();
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByRole("combobox", { name: "Collection" }),
  ).toHaveValue(root);
  await expect(dialog.getByRole("option", { name: "Top level" })).toHaveCount(
    0,
  );
  await expect(
    main(page).getByRole("menuitem", { name: "Permissions" }),
  ).toHaveCount(0);
  await dialog.getByLabel("Name").fill("Analyst child");
  await shot(page, "analyst-nested-create");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(
    main(page).getByRole("heading", { name: "Analyst child" }),
  ).toBeVisible();
  expect(state.logs[0]).toEqual({ name: "Analyst child", parent_id: root });
});

test("Uzbek dark overview and direct 404", async ({ page }) => {
  await prepare(page, "viewer", "uz");
  await page.emulateMedia({ colorScheme: "dark" });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/collections");
  await expect(
    main(page).getByRole("heading", { name: "Kolleksiyalar" }),
  ).toBeVisible();
  await shot(page, "overview-dark-uz");
  await page.goto("/collections/" + newId);
  await expect(
    main(page).getByRole("heading", { name: /Kolleksiya mavjud emas/ }),
  ).toBeVisible();
  await shot(page, "not-found");
});
