import { useEffect, useRef, useState } from "react";
import { init } from "echarts";
import { chartTheme } from "@/shared/lib/chart-theme";
import { useTheme } from "@/shared/theme";
import { Tabs, TabsList, TabsTrigger } from "@/shared/ui/tabs";

const months = [
  "Yan",
  "Fev",
  "Mar",
  "Apr",
  "May",
  "Iyn",
  "Iyl",
  "Avg",
  "Sen",
  "Okt",
  "Noy",
  "Dek",
];
const totals = [26, 44, 32, 56, 45, 68, 54, 64, 77, 65, 88, 79];

export function ExampleChart() {
  const container = useRef<HTMLDivElement>(null);
  const { resolved } = useTheme();
  const [type, setType] = useState("bar");
  useEffect(() => {
    const element = container.current!;
    const chart = init(element, undefined, { renderer: "svg" });
    const { defaults } = chartTheme(element);
    chart.setOption(defaults);
    chart.setOption({
      animation: false,
      legend: { show: false },
      xAxis: { data: months },
      series: [
        {
          type,
          name: "Savdo",
          color: getComputedStyle(element).getPropertyValue("--primary").trim(),
          data:
            type === "line"
              ? totals.map((n, i) => (i === 6 ? null : n))
              : totals,
          connectNulls: false,
          barMaxWidth: 24,
          itemStyle: { borderRadius: [3, 3, 0, 0] },
        },
      ],
    });
    const observer = new ResizeObserver(() => chart.resize());
    observer.observe(element);
    return () => {
      observer.disconnect();
      chart.dispose();
    };
  }, [resolved, type]);
  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h2 className="section-title">
          Oylik savdo{" "}
          <span className="metadata text-muted-foreground">· mln UZS</span>
        </h2>
        <Tabs value={type} onValueChange={setType} data-density="compact">
          <TabsList aria-label="Grafik turi">
            <TabsTrigger value="bar">Ustunli</TabsTrigger>
            <TabsTrigger value="line">Chiziqli</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
      <div
        className="flex min-h-48 flex-1"
        role="img"
        aria-label={months
          .map(
            (m, i) =>
              m + " " + (type === "line" && i === 6 ? "NULL" : totals[i]),
          )
          .join(", ")}
      >
        <div ref={container} aria-hidden="true" className="min-w-0 flex-1" />
      </div>
    </>
  );
}
