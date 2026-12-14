import { expect, test } from "vitest";
import { HttpError } from "@/shared/api";
import { active } from "./state";
import {
  formSchema,
  initial,
  patch,
  payload,
  errorKey,
  type Source,
} from "./model";
const base = {
  ...initial("postgres"),
  name: "Reporting",
  username: "reader",
  host: "db.invalid",
  database: "sales",
};
test("ports and engine mapping", () => {
  for (const [e, port, key] of [
    ["postgres", 5432, "postgres"],
    ["maria", 3306, "mysql"],
    ["mysql", 3306, "mysql"],
    ["mssql", 1433, "mssql"],
  ] as const) {
    expect(initial(e).port).toBe(port);
    expect(payload(initial(e)).engine).toBe(key);
  }
});
test("server boundaries and schema allowlist", () => {
  expect(formSchema.safeParse(base).success).toBe(true);
  for (const change of [
    { host: " " },
    { name: "a".repeat(201) },
    { password: "a".repeat(1025) },
    { port: 0 },
    { port: 65536 },
    { timeout_seconds: 301 },
    { pool_size: 21 },
    { max_rows: 1000001 },
    { max_rows: 0.5 },
  ])
    expect(formSchema.safeParse({ ...base, ...change }).success).toBe(false);
  expect(
    payload({ ...base, schemas: "sales\n\n public " }).options?.schemas,
  ).toEqual(["sales", "public"]);
});
test("PATCH only sends changes, never a masked password", () => {
  const source = { ...payload(base), has_password: true } as Source;
  expect(patch({ ...base, name: "New" }, source)).toEqual({ name: "New" });
  expect(patch({ ...base, password: "replacement" }, source)).toEqual({
    password: "replacement",
  });
  expect(payload(base)).not.toHaveProperty("password");
});
test("stop terminal jobs and ignore driver details", () => {
  expect(
    (["queued", "running", "success", "failed"] as const).map(active),
  ).toEqual([true, true, false, false]);
  for (const reason of [
    "auth_failed",
    "ssl_error",
    "timeout",
    "database_not_found",
    "host_not_found",
    "port_closed",
    "driver_missing",
    "host_not_allowed",
    "unknown",
  ]) {
    const error = new HttpError(
      "",
      400,
      { error: { code: "CONNECTION_FAILED", details: { reason } } },
      null,
    );
    expect(errorKey(error)).toBe(reason === "unknown" ? "failure" : reason);
  }
});
