import { useTheme } from "@/shared/theme";
import { chartColors } from "../../lib/chart-colors";
import { formatter, type Prepared, type Settings } from "@/core/visualization";
import { Input } from "@/shared/ui/input";
import { useVizLabels } from "../../model/labels";
import { Select, Text, Toggle } from "./controls";

export function AppearanceSettings({
  tab,
  settings,
  update,
  prepared,
}: {
  tab: "display" | "format";
  settings: Settings;
  update: (settings: Settings) => void;
  prepared?: Prepared;
}) {
  const { l, locale } = useVizLabels();
  const { resolved } = useTheme();
  const { display, format, colors, variant } = settings;
  const pie = variant === "pie" || variant === "donut";
  const chart = !["table", "kpi", "pivot"].includes(variant);
  const appearance = (patch: Partial<typeof display>) =>
    update({ ...settings, display: { ...display, ...patch } });
  const formatting = (patch: Partial<typeof format>) =>
    update({ ...settings, format: { ...format, ...patch } });
  const palette = (value: typeof colors.palette) =>
    update({ ...settings, colors: { ...colors, palette: value } });
  const setColor = (id: string, value?: string) => {
    const overrides = { ...colors.overrides };
    if (value) overrides[id] = value;
    else delete overrides[id];
    update({ ...settings, colors: { ...colors, overrides } });
  };
  if (tab === "format")
    return (
      <>
        <Select
          label={l("numberStyle")}
          value={format.style}
          change={(style) =>
            formatting({ style: style as typeof format.style })
          }
        >
          <option value="decimal">{l("decimal")}</option>
          <option value="percent">{l("percent")}</option>
        </Select>
        <label className="grid gap-1.5 text-sm font-medium">
          {l("decimals")}
          <Input
            type="number"
            min={0}
            max={12}
            value={format.decimals}
            onChange={(e) => {
              const n = e.target.valueAsNumber;
              if (Number.isInteger(n) && n >= 0 && n <= 12)
                formatting({ decimals: n });
            }}
          />
        </label>
        <Toggle
          label={l("compact")}
          value={format.compact}
          change={(compact) => formatting({ compact })}
        />
        <div className="grid min-w-0 grid-cols-2 gap-2">
          <Text
            label={l("prefix")}
            value={format.prefix}
            change={(prefix) => formatting({ prefix })}
            max={24}
          />
          <Text
            label={l("suffix")}
            value={format.suffix}
            change={(suffix) => formatting({ suffix })}
            max={24}
          />
        </div>
        <Select
          label={l("dateFormat")}
          value={format.date}
          change={(date) => formatting({ date: date as typeof format.date })}
        >
          {(["short", "medium", "iso"] as const).map((date) => (
            <option key={date} value={date}>
              {l(date)}
            </option>
          ))}
        </Select>
        {prepared?.kind === "kpi" && prepared.value !== null && (
          <output className="block rounded-md border bg-muted p-2 font-mono">
            {formatter(locale, format)(prepared.value)}
          </output>
        )}
      </>
    );
  const series =
    prepared?.kind === "chart"
      ? pie
        ? prepared.categories.map((label) => ({
            id: JSON.stringify(label),
            label,
          }))
        : prepared.series
      : [];
  const { color } = chartColors(
    document.documentElement,
    colors,
    series.map(({ id }) => id),
    resolved,
  );
  return (
    <>
      <Text
        label={l("chartTitle")}
        value={display.title}
        change={(title) => appearance({ title })}
      />
      {chart && (
        <>
          {!pie && (
            <>
              <Text
                label={l(variant === "horizontal" ? "yLabel" : "xLabel")}
                value={display.xLabel}
                change={(xLabel) => appearance({ xLabel })}
              />
              <Text
                label={l(variant === "horizontal" ? "xLabel" : "yLabel")}
                value={display.yLabel}
                change={(yLabel) => appearance({ yLabel })}
              />
            </>
          )}
          <Toggle
            label={l("legend")}
            value={display.legend}
            change={(legend) => appearance({ legend })}
          />
          {display.legend && (
            <Select
              label={l("legendPosition")}
              value={display.legendPosition}
              change={(legendPosition) =>
                appearance({
                  legendPosition:
                    legendPosition as typeof display.legendPosition,
                })
              }
            >
              {(["top", "bottom", "right"] as const).map((position) => (
                <option key={position} value={position}>
                  {l(position)}
                </option>
              ))}
            </Select>
          )}
          <Toggle
            label={l("labels")}
            value={display.labels}
            change={(labels) => appearance({ labels })}
          />
          {pie && (
            <Toggle
              label={l("percentages")}
              value={display.percentages}
              change={(percentages) => appearance({ percentages })}
            />
          )}
          <details className="rounded-md border p-3">
            <summary className="cursor-pointer text-sm font-medium">
              {l("colors")}
            </summary>
            <div className="mt-3 space-y-3">
              <Select
                label={l("palette")}
                value={colors.palette}
                change={(value) => palette(value as typeof colors.palette)}
              >
                <option value="categorical">{l("categorical")}</option>
                <option value="sequential">{l("sequential")}</option>
              </Select>
              {series.map(({ id, label }) => (
                <div
                  key={id}
                  className="flex items-center justify-between gap-2"
                >
                  <label className="flex min-w-0 items-center gap-2 text-sm">
                    <input
                      type="color"
                      value={color(id)}
                      onChange={(e) => setColor(id, e.target.value)}
                      className="size-7 shrink-0 cursor-pointer rounded-sm border bg-surface"
                    />
                    <span className="truncate">
                      {String(label ?? "NULL") || '""'}
                    </span>
                  </label>
                  {colors.overrides[id] && (
                    <button
                      type="button"
                      className="text-xs underline"
                      onClick={() => setColor(id)}
                    >
                      {l("reset")}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </details>
        </>
      )}
    </>
  );
}
