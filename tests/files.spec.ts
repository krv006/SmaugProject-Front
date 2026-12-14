import { test, expect, type Page } from "@playwright/test";
import { user } from "../src/test-user";
import type {
  FileOut,
  InspectOut,
  JobStatus,
  Locale,
  Role,
} from "../src/shared/api";

test.describe.configure({ mode: "parallel" });
test.use({
  viewport: { width: 1440, height: 900 },
  colorScheme: "light",
  reducedMotion: "reduce",
});
const time = "2026-12-12T08:00:00Z";
const first: FileOut = {
  id: "ready",
  original_name: "Regional sales and distribution 2026.xlsx",
  sheet: "Sales",
  file_type: "xlsx",
  size_bytes: 23902,
  table_name: "regional_sales",
  table_id: "sales-table",
  status: "ready",
  row_count: 150,
  uploaded_by: "another",
  created_at: time,
  updated_at: time,
  import_options: { header_row: 1, skip_rows: 0 },
  warnings: [{ code: "extra_cells_ignored", count: 2 }],
  error: null,
};
const workbook: FileOut = {
  ...first,
  id: "upload",
  original_name: "Workbook.xlsx",
  sheet: null,
  table_name: null,
  table_id: null,
  uploaded_by: user.id,
  status: "uploaded",
  row_count: null,
  warnings: [],
  import_options: {},
};
const csv = {
  ...workbook,
  id: "csv",
  file_type: "csv" as const,
  original_name: "Orders.csv",
};
const shot = (page: Page, name: string) =>
  page.screenshot({
    path: "test-results/files/" + name + ".png",
    animations: "disabled",
  });
const fakeFile = (name: string) => ({
  name,
  mimeType: "application/octet-stream",
  buffer: Buffer.from("orders,amount\nA,0"),
});

async function prepare(
  page: Page,
  role: Role = "admin",
  locale: Locale = "en",
) {
  const state = {
    files: [{ ...first }, { ...workbook }, { ...csv }],
    calls: [] as string[],
    inspections: [] as URLSearchParams[],
    imports: [] as {
      sheets: { sheet: string | null; table_name: string | null }[];
    }[],
    uploadError: false,
    inspectError: false,
    listError: false,
    deleteError: false,
    mismatch: true,
    failImport: false,
    delayed: Promise.resolve(),
    fileDelay: Promise.resolve(),
    inspectDelay: new Map<string, Promise<void>>(),
    jobs: new Map<
      string,
      { count: number; file: string; fail: boolean; mismatch: boolean }
    >(),
  };
  await page.route("**/api/v1/**", async (route) => {
    const req = route.request(),
      url = new URL(req.url()),
      key = url.pathname.slice(8);
    state.calls.push(req.method() + " " + key);
    const send = (json: unknown, status = 200) =>
      route.fulfill({
        status,
        json,
        headers: { "x-request-id": "file-fixture" },
      });
    if (key === "setup/status") return send({ needs_setup: false });
    if (key === "me") return send({ ...user, role, locale });
    if (key === "collections") return send([]);
    if (key === "data-sources")
      return send([
        {
          id: "internal",
          name: "Imported files",
          engine: "files",
          access_level: "sql",
          sync_status: "ok",
        },
      ]);
    if (key === "data-sources/internal/schema")
      return send({
        data_source_id: "internal",
        sync_status: "ok",
        last_synced_at: time,
        schemas: [
          {
            name: "files",
            tables: state.files
              .filter((file) => file.table_id)
              .map((file) => ({
                id: file.table_id,
                schema_name: "files",
                name: file.table_name,
                type: "table",
                row_estimate: file.row_count,
                columns: [],
              })),
          },
        ],
      });
    if (/^tables\/.+\/preview$/.test(key))
      return send({ table_id: key.split("/")[1], columns: [], rows: [] });
    if (key === "files") {
      await state.fileDelay;
      return state.listError ? send({}, 503) : send(state.files);
    }
    if (key === "files/upload" && req.method() === "POST") {
      await state.delayed;
      const raw = req.postData() ?? "";
      if (state.uploadError) return send({}, 503);
      expect(req.headers()["content-type"]).toContain("multipart/form-data");
      expect(raw).toContain('name="file"');
      return send(raw.includes(".csv") ? csv : workbook, 201);
    }
    if (key.startsWith("jobs/")) {
      const id = key.split("/")[1],
        job = state.jobs.get(id);
      if (!job) return send({}, 404);
      job.count++;
      const status: JobStatus =
        job.count === 1
          ? "queued"
          : job.count === 2
            ? "running"
            : job.fail
              ? "failed"
              : "success";
      const file = state.files.find((item) => item.id === job.file)!;
      if (status === "success")
        Object.assign(file, {
          status: "ready",
          table_id: file.table_id ?? file.id + "-table",
          row_count: 25,
          warnings: [{ code: "values_not_parsed", count: 1, column: "amount" }],
        });
      if (status === "failed" && !file.table_id) file.status = "failed";
      return send({
        id,
        target_id: job.file,
        status,
        progress: status === "running" ? 46 : 0,
        result:
          status === "success"
            ? { table_id: file.table_id, row_count: 25, rows_imported: 25 }
            : job.mismatch && status === "failed"
              ? { details: { missing: ["amount"], extra: ["cost"] } }
              : {},
      });
    }
    const match = /^files\/([^/]+)(?:\/(.+))?$/.exec(key);
    if (!match) return send({}, 404);
    const file = state.files.find((item) => item.id === match[1]);
    if (!file) return send({}, 404);
    if (match[2] === "inspect") {
      state.inspections.push(url.searchParams);
      if (state.inspectError)
        return send({ error: { code: "FILE_PARSE_ERROR" } }, 422);
      const sheet =
        file.file_type === "csv"
          ? null
          : (url.searchParams.get("sheet") ?? "Sales");
      await state.inspectDelay.get(
        sheet ?? url.searchParams.get("skip_rows") ?? "",
      );
      const names = [
        "Amount",
        "Customer",
        "Paid",
        "Date",
        "Long notes",
        ...Array.from({ length: 13 }, (_, index) => "Extra " + index),
      ];
      const data: InspectOut = {
        file_id: file.id,
        file_type: file.file_type,
        sheet,
        sheets: file.file_type === "csv" ? null : ["Sales", "Expenses"],
        delimiter: url.searchParams.get("delimiter") ?? ",",
        encoding: url.searchParams.get("encoding") ?? "utf-8",
        header_row: Number(url.searchParams.get("header_row") ?? 1),
        skip_rows: Number(url.searchParams.get("skip_rows") ?? 0),
        columns: names.map((source_name, index) => ({
          index,
          source_name,
          name: source_name.toLowerCase().replaceAll(" ", "_"),
          type:
            index === 0
              ? "number"
              : index === 2
                ? "boolean"
                : index === 3
                  ? "date"
                  : "text",
          date_format: null,
        })),
        rows: [
          [
            0,
            sheet === "Expenses" ? "Expense sample" : "Sales sample",
            false,
            "2026-12-12",
            "",
            ...Array.from({ length: 13 }, () => null),
          ],
        ],
      };
      return send(data);
    }
    if (match[2] === "import") {
      const body = req.postDataJSON() as (typeof state.imports)[number];
      state.imports.push(body);
      const jobs = body.sheets.map((sheet, index) => {
        const target = index ? file.id + "-" + index : file.id;
        const data = index ? { ...file, id: target } : file;
        const table_name = sheet.table_name ?? "table_" + index;
        Object.assign(data, {
          table_name,
          sheet: sheet.sheet,
          status: "importing",
        });
        if (index) state.files.push(data);
        const job_id = "import-" + state.imports.length + "-" + index;
        state.jobs.set(job_id, {
          file: target,
          count: 0,
          fail: state.failImport || index > 0,
          mismatch: false,
        });
        return { file_id: target, table_name, job_id };
      });
      return send({ jobs }, 202);
    }
    if (match[2] === "replace" || match[2] === "append") {
      const job_id = match[2] + "-" + (state.jobs.size + 1);
      state.jobs.set(job_id, {
        file: file.id,
        count: 0,
        fail: state.mismatch,
        mismatch: state.mismatch,
      });
      return send({ job_id, status: "queued" }, 202);
    }
    if (req.method() === "DELETE") {
      if (state.deleteError) return send({}, 409);
      state.files = state.files.filter((item) => item.id !== file.id);
      return route.fulfill({ status: 204 });
    }
    return send(file);
  });
  return state;
}

test("populated management, filters, owner privacy and detail", async ({
  page,
}) => {
  await prepare(page);
  await page.goto("/files");
  await expect(
    page.getByRole("heading", { name: "Files & Spreadsheet Imports" }),
  ).toBeVisible();
  await expect(page.getByText(first.original_name)).toBeVisible();
  await shot(page, "management");
  await page
    .getByRole("button", { name: "Actions · " + first.original_name })
    .click();
  await expect(
    page.getByRole("menuitem", { name: "Replace file" }),
  ).toBeVisible();
  await shot(page, "management-actions");
  await page.keyboard.press("Escape");
  await page.getByRole("textbox", { name: "Search files" }).fill("absent");
  await expect(page.getByText("No matching files")).toBeVisible();
  await shot(page, "no-results");
  await page.getByRole("button", { name: "Clear filters" }).click();
  await page.getByRole("link", { name: first.original_name }).click();
  await expect(
    page.getByText("extra cells ignored", { exact: false }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Open in Data Explorer" }),
  ).toHaveAttribute("href", "/data?source=internal&table=sales-table");
  await shot(page, "detail");
});

test("Analyst actions are limited to owned files; Viewer requests none", async ({
  page,
  browser,
}) => {
  await prepare(page, "analyst");
  await page.goto("/files/ready");
  await expect(
    page.getByRole("heading", { name: first.original_name }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Replace file" })).toHaveCount(
    0,
  );
  await expect(page.getByRole("button", { name: "Delete file" })).toHaveCount(
    0,
  );
  await shot(page, "analyst-read");
  await page.goto("/files/upload");
  await expect(
    page.getByRole("link", { name: "Adjust configuration" }),
  ).toBeVisible();
  const other = await browser.newPage();
  try {
    const state = await prepare(other, "viewer");
    const origin = new URL(page.url()).origin;
    await other.goto(origin + "/files/ready");
    await expect(other.getByRole("alert")).toBeVisible();
    expect(state.calls.some((call) => call.includes(" files"))).toBe(false);
    await shot(other, "forbidden");
  } finally {
    await other.close();
  }
});

test("loading, backend error and empty list", async ({ page }) => {
  const state = await prepare(page);
  let release!: () => void;
  state.fileDelay = new Promise((resolve) => {
    release = resolve;
  });
  state.listError = true;
  await page.goto("/files");
  await expect(
    page.getByRole("heading", { name: "Files & Spreadsheet Imports" }),
  ).toBeVisible();
  await expect(page.getByRole("main").getByRole("status")).toBeVisible();
  await shot(page, "list-loading");
  release();
  await expect(page.getByRole("alert")).toBeVisible();
  await shot(page, "list-error");
  state.listError = false;
  state.files = [];
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(page.getByText("No spreadsheets uploaded yet")).toBeVisible();
  await shot(page, "list-empty");
});

test("upload validation, progress, failure, recovery and CSV reinspection", async ({
  page,
}) => {
  const state = await prepare(page);
  await page.goto("/files/import");
  const picker = page.locator("input[type=file]");
  await expect(
    page.getByRole("button", { name: "Choose file", exact: true }),
  ).toBeVisible();
  await shot(page, "upload");
  await picker.setInputFiles(fakeFile("invalid.exe"));
  await expect(page.getByText("Choose a supported file format.")).toBeVisible();
  await picker.evaluate((input: HTMLInputElement) => {
    const file = new File(["x"], "oversized.csv");
    Object.defineProperty(file, "size", { value: Number.MAX_SAFE_INTEGER });
    const transfer = new DataTransfer();
    transfer.items.add(file);
    input.files = transfer.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await expect(
    page.getByText("The file exceeds the upload limit."),
  ).toBeVisible();
  await shot(page, "upload-invalid");
  await picker.setInputFiles(fakeFile("Orders.csv"));
  state.uploadError = true;
  let release!: () => void;
  state.delayed = new Promise((resolve) => {
    release = resolve;
  });
  await page.getByRole("button", { name: "Upload File", exact: true }).click();
  await expect(page.getByRole("progressbar")).toBeVisible();
  await shot(page, "upload-progress");
  release();
  await expect(page.getByText("The operation failed.")).toBeVisible();
  await shot(page, "upload-failure");
  state.uploadError = false;
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(
    page.getByRole("table", { name: "Inspection sample" }),
  ).toBeVisible();
  await page.getByText("Inspection settings", { exact: true }).click();
  await page.getByLabel("Delimiter").selectOption(";");
  await page.getByLabel("Encoding").selectOption("windows-1251");
  await page.getByLabel("Header row (0 = no header)").fill("0");
  await page.getByLabel("Skip rows").fill("2");
  await page.getByRole("button", { name: "Apply and inspect" }).click();
  await expect
    .poll(() =>
      state.inspections.some(
        (query) =>
          query.get("delimiter") === ";" &&
          query.get("skip_rows") === "2" &&
          query.get("header_row") === "0" &&
          query.get("encoding") === "windows-1251",
      ),
    )
    .toBe(true);
  await shot(page, "csv-inspection");
  state.inspectError = true;
  await page.getByLabel("Skip rows").fill("3");
  await page.getByRole("button", { name: "Apply and inspect" }).click();
  await expect(page.getByRole("alert")).toContainText(
    "The server could not read the spreadsheet.",
  );
  await shot(page, "inspection-failure");
  state.inspectError = false;
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(page.getByRole("button", { name: "Next" })).toBeEnabled();
});

test("Excel sheet isolation, mapping validation, multi-job partial result, Explorer", async ({
  page,
}) => {
  const state = await prepare(page);
  await page.goto("/files/import?file=upload");
  await expect(page.getByText("Sales sample")).toBeVisible();
  await shot(page, "excel-selection");
  const preview = page.getByRole("region", { name: "Inspection sample" });
  expect(await preview.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(
    true,
  );
  await expect(preview.getByText("0", { exact: true })).toBeVisible();
  await expect(preview.getByText("False", { exact: true })).toBeVisible();
  await expect(
    preview.getByText("NULL", { exact: true }).first(),
  ).toBeAttached();
  await preview.evaluate((el) => {
    el.scrollLeft = el.scrollWidth;
  });
  await shot(page, "wide-preview");
  let release!: () => void;
  state.inspectDelay.set(
    "Expenses",
    new Promise((resolve) => {
      release = resolve;
    }),
  );
  await page.getByRole("button", { name: "Expenses", exact: true }).click();
  await expect(page.getByRole("status")).toBeVisible();
  await shot(page, "inspection-loading");
  await page.getByRole("button", { name: "Sales", exact: true }).click();
  release();
  await expect(page.getByText("Sales sample")).toBeVisible();
  await expect(page.getByText("Expense sample")).toHaveCount(0);
  await page.getByRole("checkbox", { name: "Include · Expenses" }).check();
  await page.getByRole("button", { name: "Expenses", exact: true }).click();
  await expect(page.getByText("Expense sample")).toBeVisible();
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByLabel("Target table name").fill("expenses_2026");
  await page.getByRole("button", { name: "Sales", exact: true }).click();
  await page
    .getByRole("checkbox", { name: "Configure columns manually" })
    .check();
  await page.getByLabel("Target column · Customer").fill("amount");
  await expect(page.getByText("Names must be unique.").first()).toBeVisible();
  await shot(page, "column-validation");
  await page.getByLabel("Target column · Customer").fill("client");
  await page.getByLabel("Target table name").fill("sales_2026");
  await shot(page, "column-mapping");
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByRole("heading", { name: "Review" })).toBeVisible();
  await shot(page, "import-review");
  await page.getByRole("button", { name: "Start import", exact: true }).click();
  await expect(page.getByText("Queued", { exact: true }).first()).toBeVisible();
  await expect(
    page.getByText("Running", { exact: true }).first(),
  ).toBeVisible();
  await shot(page, "import-running");
  await expect(
    page.getByRole("heading", { name: "Import partially completed" }),
  ).toBeVisible({ timeout: 12000 });
  await expect(
    page.getByText("Values not parsed", { exact: false }),
  ).toBeVisible();
  await expect(page.getByText("Import failed", { exact: true })).toBeVisible();
  expect(state.imports[0].sheets.map((sheet) => sheet.table_name)).toEqual([
    "sales_2026",
    "expenses_2026",
  ]);
  await shot(page, "partial-success-warnings");
  await page.getByRole("link", { name: "Open in Data Explorer" }).click();
  await expect(page).toHaveURL(/data\?source=internal&table=upload-table/);
  await expect(
    page.getByRole("heading", { name: "files.sales_2026" }),
  ).toBeVisible();
});

test("replace, append mismatch and delete failure preserve existing files", async ({
  page,
}) => {
  const state = await prepare(page);
  await page.goto("/files/ready");
  const replace = page.getByRole("button", {
    name: "Replace file",
    exact: true,
  });
  await replace.click();
  await shot(page, "replace");
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.getByRole("button", { name: "Append data", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog
    .locator("input[type=file]")
    .setInputFiles(fakeFile("append.xlsx"));
  await shot(page, "append");
  await dialog
    .getByRole("button", { name: "Append data", exact: true })
    .click();
  await expect(page.getByText("Columns do not match")).toBeVisible({
    timeout: 12000,
  });
  await expect(page.getByText("cost", { exact: true })).toBeVisible();
  await shot(page, "mismatch");
  state.mismatch = false;
  await replace.click();
  await dialog
    .locator("input[type=file]")
    .setInputFiles(fakeFile("replace.xlsx"));
  await dialog
    .getByRole("button", { name: "Replace file", exact: true })
    .click();
  await expect(page.getByText("Succeeded", { exact: true })).toBeVisible({
    timeout: 12000,
  });
  state.deleteError = true;
  await page.getByRole("button", { name: "Delete file", exact: true }).click();
  const confirmation = page.getByRole("alertdialog");
  await expect(
    confirmation.getByRole("button", { name: "Cancel" }),
  ).toBeFocused();
  await shot(page, "delete-confirmation");
  await confirmation.getByRole("button", { name: "Delete file" }).click();
  await expect(confirmation.getByRole("alert")).toBeVisible();
  await shot(page, "delete-failure");
  state.deleteError = false;
  await confirmation.getByRole("button", { name: "Delete file" }).click();
  await expect(page).toHaveURL(/\/files$/);
  await expect(page.getByText(first.original_name)).toHaveCount(0);
});

test("unsaved navigation protection and failed import recovery", async ({
  page,
}) => {
  const state = await prepare(page);
  state.failImport = true;
  await page.goto("/files/import?file=csv");
  await expect(page.getByText("Sales sample")).toBeVisible();
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByLabel("Target table name").fill("quarterly_sales");
  await page
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "Files", exact: true })
    .click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByLabel("Target table name")).toHaveValue(
    "quarterly_sales",
  );
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Start import" }).click();
  await expect(
    page.getByRole("heading", { name: "Import failed" }),
  ).toBeVisible({ timeout: 12000 });
  await shot(page, "import-failure");
  await page.getByRole("link", { name: "Adjust configuration" }).click();
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByLabel("Target table name")).toHaveValue(
    "quarterly_sales",
  );
  state.failImport = false;
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Start import" }).click();
  await expect(
    page.getByRole("heading", { name: "Import completed" }),
  ).toBeVisible({ timeout: 12000 });
  await expect(
    page.getByText("Values not parsed", { exact: false }),
  ).toBeVisible();
  await shot(page, "import-success-warnings");
});

for (const [locale, title] of [
  ["uz", "Fayllar va jadval importi"],
  ["ru", "Файлы и импорт таблиц"],
] as const) {
  test(locale + " dark theme at 1280 pixels", async ({ page }) => {
    await prepare(page, "admin", locale);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/files");
    await expect(page.getByRole("heading", { name: title })).toBeVisible({
      timeout: 20000,
    });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(1280);
    await shot(page, "dark-1280-" + locale);
    await page.goto("/files/import?file=upload");
    await expect(
      page.getByRole("region", {
        name: locale === "uz" ? "Tekshirish namunasi" : "Предпросмотр",
      }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(1280);
    await shot(page, "dark-inspection-1280-" + locale);
  });
}
