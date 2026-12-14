import { z } from "zod";
import {
  HttpError,
  type DataSourceOut,
  type DataSourceCreate,
  type DataSourceUpdate,
} from "@/shared/api";
import type { Word } from "./labels";

export const engines = {
  postgres: ["PostgreSQL", "12+", 5432],
  mysql: ["MySQL", "8.0+", 3306],
  maria: ["MariaDB", "10.5+", 3306],
  mssql: ["Microsoft SQL Server", "2016+", 1433],
} as const;
export type Engine = keyof typeof engines;
export const choices = Object.keys(engines) as Engine[];
export type Source = DataSourceOut & { engine: DataSourceCreate["engine"] };
export function external(s: DataSourceOut): s is Source {
  return (
    (s.engine === "postgres" || s.engine === "mysql" || s.engine === "mssql") &&
    s.access_level === "sql"
  );
}
export function engineName(engine: Engine) {
  return engine === "mysql"
    ? "MySQL / MariaDB"
    : engine === "mssql"
      ? "MSSQL"
      : engines[engine][0];
}
const field = (max = 255) =>
  z
    .string()
    .trim()
    .min(1, "required")
    .refine((v) => Array.from(v).length <= max, "limit " + max);
const number = (max: number) =>
  z
    .number({ error: "range " + max })
    .int("range " + max)
    .min(1, "range " + max)
    .max(max, "range " + max);
const options = z.object({
  ssl_mode: z.enum(["disabled", "require", "verify"]).default("disabled"),
  timeout_seconds: number(300).default(60),
  max_rows: number(1000000).default(10000),
  pool_size: number(20).default(5),
  schemas: z.array(z.string()).nullish(),
});
export const formSchema = z.object({
  engine: z.enum(choices),
  name: field(200),
  host: field(),
  database: field(),
  username: field(),
  port: number(65535),
  password: z
    .string()
    .refine((v) => Array.from(v).length <= 1024, "limit 1024"),
  ssl_mode: options.shape.ssl_mode.removeDefault(),
  timeout_seconds: number(300),
  max_rows: number(1000000),
  pool_size: number(20),
  schemas: z.string(),
});
export type Values = z.infer<typeof formSchema>;
export function initial(engine: Engine, s?: Source): Values {
  const o = options.parse(s?.options ?? {});
  return {
    engine,
    name: s?.name ?? "",
    host: s?.host ?? "",
    database: s?.database ?? "",
    username: s?.username ?? "",
    port: s?.port ?? engines[engine][2],
    password: "",
    ...o,
    schemas: o.schemas?.join("\n") ?? "",
  };
}
export function payload(v: Values): DataSourceCreate {
  const {
    engine,
    name,
    host,
    database,
    port,
    username,
    password,
    schemas,
    ...settings
  } = v;
  const names = schemas
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);
  return {
    engine: engine === "maria" ? "mysql" : engine,
    name,
    host,
    database,
    port,
    username,
    ...(password ? { password } : {}),
    options: { ...settings, schemas: names.length ? names : null },
  };
}
export function patch(v: Values, s: Source): DataSourceUpdate {
  const before = payload(initial(s.engine, s));
  return Object.fromEntries(
    Object.entries(payload(v)).filter(
      ([k, value]) =>
        k !== "engine" &&
        JSON.stringify(value) !==
          JSON.stringify(before[k as keyof DataSourceCreate]),
    ),
  );
}
const reasons = [
  "auth_failed",
  "host_not_allowed",
  "host_not_found",
  "port_closed",
  "database_not_found",
  "timeout",
  "ssl_error",
  "driver_missing",
] as const;
export function errorKey(e: unknown): Word | "forbidden" | "notFound" {
  if (e instanceof HttpError) {
    if (e.status === 403) return "forbidden";
    if (e.status === 404) return "notFound";
    if (e.status === 409) return "conflict";
    if (e.code === "CONNECTION_FAILED")
      return reasons.find((key) => key === e.details?.reason) ?? "failure";
    if (e.status === 422 || e.code === "VALIDATION_ERROR") return "invalid";
  }
  return "failure";
}
export function stamp(value: string | null) {
  if (!value) return "—";
  const d = new Date(value);
  return (
    d.toLocaleDateString("ru-RU") +
    " " +
    d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
  );
}
