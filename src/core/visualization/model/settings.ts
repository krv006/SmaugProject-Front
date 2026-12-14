import { z } from "zod";
import type { QuestionOut } from "@/shared/api";

export const variants = [
  "table",
  "kpi",
  "vertical",
  "horizontal",
  "stacked_bar",
  "line",
  "area",
  "pie",
  "donut",
  "pivot",
] as const;
export type Variant = (typeof variants)[number];
export const backendType = {
  table: "table",
  kpi: "kpi",
  vertical: "bar",
  horizontal: "bar",
  stacked_bar: "stacked_bar",
  line: "line",
  area: "area",
  pie: "pie",
  donut: "pie",
  pivot: "pivot",
} as const satisfies Record<Variant, QuestionOut["viz_type"]>;

const field = z.strictObject({
  name: z.string(),
  index: z.number().int().nonnegative().optional(),
});
const color = z.string().regex(/^#[\da-f]{6}$/i);
const text = z.string().max(200).default("");
const mapping = z.strictObject({
  x: field.optional(),
  measures: z.array(field).max(16).default([]),
  series: field.optional(),
  pivotColumn: field.optional(),
  comparison: field.optional(),
});

const schema = z.strictObject({
  version: z.literal(1),
  variant: z.enum(variants),
  mapping: mapping.prefault({}),
  display: z
    .strictObject({
      title: text,
      xLabel: text,
      yLabel: text,
      legend: z.boolean().default(true),
      legendPosition: z.enum(["top", "bottom", "right"]).default("bottom"),
      labels: z.boolean().default(false),
      percentages: z.boolean().default(false),
    })
    .prefault({}),
  format: z
    .strictObject({
      decimals: z.number().int().min(0).max(12).default(2),
      style: z.enum(["decimal", "percent"]).default("decimal"),
      compact: z.boolean().default(false),
      prefix: z.string().max(24).default(""),
      suffix: z.string().max(24).default(""),
      date: z.enum(["short", "medium", "iso"]).default("short"),
    })
    .prefault({}),
  colors: z
    .strictObject({
      palette: z.enum(["categorical", "sequential"]).default("categorical"),
      overrides: z.record(z.string().max(300), color).default({}),
    })
    .prefault({}),
  table: z
    .array(
      z.strictObject({
        field,
        hidden: z.boolean().default(false),
        label: text,
        align: z.enum(["auto", "left", "center", "right"]).default("auto"),
        rule: z
          .strictObject({ operator: z.enum(["gte", "lte"]), value: z.number() })
          .optional(),
      }),
    )
    .default([]),
});

export type Settings = z.output<typeof schema>;
export type Field = z.output<typeof field>;
export type Persisted = Pick<QuestionOut, "viz_type" | "viz_settings">;

export function defaults(variant: Variant): Settings {
  return schema.parse({ version: 1, variant });
}

export function restore(saved: Persisted) {
  if (saved.viz_settings == null || !Object.keys(saved.viz_settings).length) {
    const variant = variants.find(
      (item) => backendType[item] === saved.viz_type,
    );
    return { settings: defaults(variant ?? "table"), invalid: false };
  }
  const parsed = schema.safeParse(saved.viz_settings);
  if (parsed.success && backendType[parsed.data.variant] === saved.viz_type)
    return { settings: parsed.data, invalid: false };
  return { settings: defaults("table"), invalid: true };
}

export function serializeSettings(settings: Settings): Persisted | undefined {
  const validated = schema.safeParse(settings);
  if (!validated.success) return;
  // Python json.dumps uses ASCII escapes and spaces after separators by default.
  const json = JSON.stringify(validated.data).replace(
    /[\u007f-\uffff]/g,
    (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"),
  );
  let size = json.length;
  let quoted = false;
  for (let i = 0; i < json.length; i++) {
    if (quoted && json[i] === "\\") i++;
    else if (json[i] === '"') quoted = !quoted;
    else if (!quoted && (json[i] === "," || json[i] === ":")) size++;
  }
  if (size <= 20_000)
    return {
      viz_type: backendType[settings.variant],
      viz_settings: validated.data,
    };
}
