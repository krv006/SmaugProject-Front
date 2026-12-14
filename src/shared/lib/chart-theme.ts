import type { EChartsOption } from "echarts";

export function chartTheme(element: Element = document.documentElement) {
  const styles = getComputedStyle(element);
  const token = (name: string) => styles.getPropertyValue("--" + name).trim();
  const palette = (name: string) =>
    token(name)
      .split(",")
      .map((color) => color.trim());
  const categorical = palette("categorical");
  const sequential = palette("sequential");
  const axis = {
    axisLabel: { color: token("secondary-text"), fontSize: 12 },
    axisTick: { show: false },
    axisLine: { show: false },
  };
  const dark = element.closest(".dark") !== null;
  const defaults: EChartsOption = {
    animation: !matchMedia("(prefers-reduced-motion: reduce)").matches,
    color: categorical,
    textStyle: { fontFamily: styles.fontFamily, color: token("foreground") },
    grid: { left: 44, right: 16, top: 12, bottom: 28 },
    xAxis: { ...axis, type: "category" },
    yAxis: {
      ...axis,
      type: "value",
      splitLine: { lineStyle: { color: token("border") } },
    },
    legend: { textStyle: { color: token("secondary-text") } },
    tooltip: {
      trigger: "axis",
      renderMode: "richText",
      confine: true,
      backgroundColor: token(dark ? "elevated" : "foreground"),
      borderColor: token("border-strong"),
      borderWidth: dark ? 1 : 0,
      textStyle: {
        color: token(dark ? "foreground" : "background"),
        fontSize: 12,
      },
    },
  };
  return { defaults, categorical, sequential };
}
