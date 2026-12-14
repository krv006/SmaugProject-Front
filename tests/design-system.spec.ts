import { expect, test, type Page } from "@playwright/test";

function luminance(hex: string) {
  const channels = hex.match(/[\da-f]{2}/gi)!.map((channel) => {
    const n = parseInt(channel, 16) / 255;
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
  });
  return (
    0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2] + 0.05
  );
}

async function contrast(page: Page) {
  const tokens = await page.evaluate(() => {
    const style = getComputedStyle(document.documentElement);
    return Object.fromEntries(
      Array.from(style)
        .filter((key) => key.startsWith("--"))
        .map((key) => [key.slice(2), style.getPropertyValue(key).trim()]),
    );
  });
  function check(a: string, b: string, min = 4.5) {
    const first = luminance(tokens[a]),
      second = luminance(tokens[b]);
    expect(
      Math.max(first / second, second / first),
      a + " / " + b,
    ).toBeGreaterThanOrEqual(min);
  }
  for (const bg of ["background", "surface", "elevated"]) {
    for (const text of [
      "foreground",
      "secondary-text",
      "muted-foreground",
      "primary",
    ])
      check(text, bg);
    check("input", bg, 3);
  }
  check("primary", "primary-subtle");
  check("primary-foreground", "primary");
  check("primary-foreground", "primary-hover");
  check("primary-foreground", "danger");
  for (const status of ["success", "warning", "danger", "info"])
    check(status, status + "-bg");
}

const path = "test-results/design-system/";
test("Precision themes, density, keyboard and overlays", async ({ page }) => {
  test.setTimeout(60000);
  page.setDefaultTimeout(7000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/api/v1/setup/status", (route) =>
    route.fulfill({ json: { needs_setup: true } }),
  );
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto("/dev/design-system");
  await expect(page.locator('[role="img"] svg')).toBeVisible({
    timeout: 20000,
  });
  await page.evaluate(() => document.fonts.ready);
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const table = page.getByTestId("table-example");
  await button("Light").click();
  await contrast(page);
  await expect(table.locator("tbody tr").first()).toHaveCSS("height", "40px");
  await expect(button("Yangi savol")).toHaveCSS("height", "36px");
  await expect(button("Saqlash")).toBeDisabled();
  await expect(page.locator("#limit")).toHaveAttribute("aria-invalid", "true");
  await page.mouse.move(0, 0);
  expect(
    await page.evaluate(() =>
      Array.from(document.fonts)
        .filter((font) => font.status === "loaded")
        .map((font) => font.family.replace(/["']/g, "")),
    ),
  ).toEqual(
    expect.arrayContaining(["Inter Variable", "JetBrains Mono Variable"]),
  );
  await page.screenshot({ path: path + "light-1440.png" });
  await table.screenshot({ path: path + "standard.png" });
  await button("Compact").click();
  await page.mouse.move(0, 0);
  await expect(table.locator("tbody tr").first()).toHaveCSS("height", "32px");
  await table.screenshot({ path: path + "compact.png" });
  await button("Dark").click();
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(page.locator('[role="img"] svg')).toBeVisible();
  await contrast(page);
  await page.locator('[role="img"] svg').hover();
  await page.waitForTimeout(300);
  await page
    .locator('[role="img"]')
    .screenshot({ path: path + "dark-tooltip.png" });
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path + "dark-1440.png" });
  await button("Dialog").focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveCSS("background-color", "rgb(24, 24, 27)");
  await page.keyboard.press("Tab");
  expect(
    await dialog.evaluate((el) => el.contains(document.activeElement)),
  ).toBe(true);
  await page.keyboard.press("Escape");
  await expect(button("Dialog")).toBeFocused();
  await expect(button("Dialog")).toHaveCSS("outline-width", "2px");
  await button("Tasdiqlash").click();
  await expect(button("Qolish")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(button("Tasdiqlash")).toBeFocused();
  await button("System").click();
  await expect(page.locator("html")).not.toHaveClass(/dark/);
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveClass(/dark/);
  await button("Light").click();
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.mouse.move(0, 0);
  await page.screenshot({ path: path + "desktop-1280.png" });
  await page.screenshot({ path: path + "full-1280.png", fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    1280,
  );
  expect(
    await page
      .locator("button")
      .evaluateAll((nodes) =>
        nodes
          .filter(
            (n) =>
              n.scrollWidth > n.clientWidth + 1 ||
              n.scrollHeight > n.clientHeight + 1,
          )
          .map((n) => [
            n.textContent,
            n.dataset.slot,
            n.scrollWidth,
            n.clientWidth,
            n.scrollHeight,
            n.clientHeight,
          ]),
      ),
  ).toEqual([]);
  await button("Hudud, Toshkent").click();
  await page.getByRole("dialog").getByRole("combobox").fill("Bux");
  await page.keyboard.press("Enter");
  await expect(button("Hudud, Buxoro")).toBeVisible();
  await page.getByRole("tab", { name: "Chiziqli" }).click();
  await expect(page.getByRole("img")).toHaveAccessibleName(/NULL/);
  expect(errors).toEqual([]);
});
