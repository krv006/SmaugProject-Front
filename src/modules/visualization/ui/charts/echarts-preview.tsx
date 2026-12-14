import { useEffect, useMemo, useRef, useState, useLayoutEffect } from "react";
import ReactECharts from "echarts-for-react/lib/core";
import * as echarts from "echarts/core";
import { BarChart, LineChart, PieChart } from "echarts/charts";
import {
  GridComponent,
  LegendComponent,
  TooltipComponent,
} from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import type { EChartsOption } from "echarts";
import { chartColors } from "../../lib/chart-colors";
import {
  dateLabel,
  formatter,
  localizedNumber,
  type Prepared,
  type Settings,
} from "@/core/visualization";

echarts.use([
  BarChart,
  LineChart,
  PieChart,
  GridComponent,
  LegendComponent,
  TooltipComponent,
  CanvasRenderer,
]);

const canvasOptions = { renderer: "canvas" as const };

type Data = Extract<Prepared, { kind: "chart" }>;
const dimensionLabel = (value: Data["categories"][number]) =>
  value === null ? "NULL" : value === "" ? '""' : String(value);

function distinctLabels(labels: string[]) {
  const existing = new Set<string>();
  const raw = new Set(labels);
  return labels.map((label, index) => {
    if (!existing.has(label)) {
      existing.add(label);
      return label;
    }
    let name = label + " (" + (index + 1) + ")";
    while (existing.has(name) || raw.has(name)) name += "·";
    existing.add(name);
    return name;
  });
}

export default function Chart({
  data,
  settings,
  locale,
  theme,
  height,
  title,
  onError,
}: {
  data: Data;
  settings: Settings;
  locale: string;
  theme: "light" | "dark";
  height: number;
  title: string;
  onError: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const ready = useRef(false);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (!ready.current) onError();
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [onError]);
  const [element, setElement] = useState<HTMLDivElement>();
  useLayoutEffect(() => {
    if (!document.createElement("canvas").getContext("2d")) {
      onError();
      return;
    }
    if (host.current) setElement(host.current);
  }, [onError]);
  const option = useMemo((): EChartsOption | undefined => {
    if (!element) return;
    const pie = settings.variant === "pie" || settings.variant === "donut";
    const ids = pie
      ? data.categories.map((value) => JSON.stringify(value))
      : data.series.map(({ id }) => id);
    const { defaults, palette, color } = chartColors(
      element,
      settings.colors,
      ids,
      theme,
    );
    const styles = getComputedStyle(element);
    const fmt = formatter(locale, settings.format);
    const labels = distinctLabels(
      data.categories.map((value) =>
        data.date && typeof value === "string"
          ? dateLabel(value, data.time, locale, settings.format.date)
          : dimensionLabel(value),
      ),
    );
    const display = settings.display;
    const position = display.legendPosition;
    const legend = {
      ...defaults.legend,
      show: display.legend,
      type: "scroll" as const,
      top: position === "top" || position === "right" ? 0 : undefined,
      bottom: position === "bottom" ? 0 : undefined,
      right: position === "right" ? 0 : undefined,
      orient:
        position === "right" ? ("vertical" as const) : ("horizontal" as const),
    };
    const valueFormatter = (value: unknown) =>
      typeof value === "number" ? fmt(value) : "NULL";
    const base: EChartsOption = {
      animation: false,
      color: palette,
      textStyle: defaults.textStyle,
      legend,
    };
    if (pie)
      return {
        ...base,
        tooltip: { ...defaults.tooltip, trigger: "item", valueFormatter },
        series: [
          {
            type: "pie",
            radius: settings.variant === "donut" ? ["42%", "66%"] : "66%",
            center:
              position === "right" && display.legend
                ? ["42%", "50%"]
                : ["50%", "50%"],
            label: {
              show: display.labels || display.percentages,
              overflow: "truncate",
              width: 110,
              color: getComputedStyle(element)
                .getPropertyValue("--foreground")
                .trim(),
              formatter: (item) =>
                [
                  display.labels ? valueFormatter(item.value) : "",
                  display.percentages
                    ? localizedNumber(locale, {
                        style: "percent",
                        maximumFractionDigits: 1,
                      })((item.percent ?? 0) / 100)
                    : "",
                ]
                  .filter(Boolean)
                  .join(" · "),
            },
            data: labels.map((name, i) => ({
              name,
              value: data.series[0].values[i]!,
              itemStyle: {
                color: color(ids[i]),
              },
            })),
          },
        ],
      };
    const horizontal = settings.variant === "horizontal";
    const foreground = styles.getPropertyValue("--secondary-text").trim();
    const category = {
      type: "category" as const,
      data: labels,
      name: display.xLabel,
      nameLocation: "middle" as const,
      nameGap: horizontal ? 105 : 32,
      axisLabel: {
        color: foreground,
        width: horizontal ? 100 : 105,
        overflow: "truncate" as const,
      },
      axisTick: { show: false },
      axisLine: {
        show: true,
        lineStyle: { color: styles.getPropertyValue("--border-strong").trim() },
      },
    };
    const value = {
      type: "value" as const,
      name: display.yLabel,
      nameLocation: "middle" as const,
      nameGap: horizontal ? 35 : 85,
      axisLabel: { color: foreground, formatter: valueFormatter },
      splitLine: {
        lineStyle: { color: styles.getPropertyValue("--border").trim() },
      },
    };
    const line = settings.variant === "line" || settings.variant === "area";
    const names = distinctLabels(
      data.series.map((entry) => dimensionLabel(entry.label)),
    );
    return {
      ...base,
      grid: {
        left: horizontal ? 122 : display.yLabel ? 100 : 30,
        right: display.legend && position === "right" ? 115 : 26,
        top: display.legend && position === "top" ? 38 : 16,
        bottom:
          (display.legend && position === "bottom" ? 58 : 35) +
          (display.xLabel || display.yLabel ? 20 : 0),
        containLabel: true,
      },
      tooltip: { ...defaults.tooltip, trigger: "axis", valueFormatter },
      xAxis: horizontal ? value : category,
      yAxis: horizontal ? { ...category, inverse: true } : value,
      series: data.series.map((entry, i) => ({
        id: entry.id,
        name: names[i],
        type: line ? "line" : "bar",
        data: entry.values,
        itemStyle: { color: color(entry.id) },
        label: {
          show: display.labels && data.categories.length <= 100,
          color: foreground,
          position: horizontal ? "right" : "top",
          formatter: (item: { value: unknown }) => valueFormatter(item.value),
        },
        ...(line
          ? {
              connectNulls: false,
              showSymbol: data.categories.length < 35,
              areaStyle:
                settings.variant === "area" ? { opacity: 0.2 } : undefined,
            }
          : {
              stack: settings.variant === "stacked_bar" ? "total" : undefined,
              barMaxWidth: 64,
            }),
      })),
    };
  }, [data, settings, locale, theme, element]);
  return (
    <div
      ref={host}
      role="img"
      aria-label={
        title + " · " + data.categories.length + " × " + data.series.length
      }
    >
      {option && (
        <ReactECharts
          echarts={echarts}
          option={option}
          notMerge
          opts={canvasOptions}
          style={{ height, width: "100%" }}
          onChartReady={() => {
            ready.current = true;
          }}
        />
      )}
    </div>
  );
}
