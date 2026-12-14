import {
  Component,
  lazy,
  Suspense,
  useMemo,
  useCallback,
  useState,
  type ReactNode,
} from "react";
import {
  dateLabel,
  formatter,
  localizedNumber,
  isDate,
  prepare,
  resolve,
  type Dataset,
  type Prepared,
  type Settings,
} from "@/core/visualization";
import { ResultTable } from "@/core/query";
import { Button } from "@/shared/ui/button";
import { NullValue } from "@/shared/ui/feedback";
import { useVizLabels } from "../../model/labels";

const Chart = lazy(() => import("../charts/echarts-preview"));

class RenderBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function VisualizationRenderer({
  data,
  settings,
  locale,
  theme,
  height,
  title,
  prepared,
  recover,
}: {
  data: Dataset;
  settings: Settings;
  locale: string;
  theme: "light" | "dark";
  height: number;
  title: string;
  prepared?: Prepared;
  recover?: () => void;
}) {
  const { l, t } = useVizLabels();
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const failChart = useCallback(() => setFailed(true), []);
  const view = useMemo(
    () => prepared ?? prepare(data, settings),
    [prepared, data, settings],
  );
  const format = useMemo(
    () => formatter(locale, settings.format),
    [locale, settings.format],
  );
  const cell = (value: unknown, type: Dataset["columns"][number]["type"]) => {
    if (value === null) return <NullValue />;
    if (value === "") return '""';
    if (typeof value === "number" && type !== "id") return format(value);
    if (typeof value === "string" && isDate(type))
      return dateLabel(
        value,
        type === "datetime",
        locale,
        settings.format.date,
      );
    return typeof value === "string" ? value : (JSON.stringify(value) ?? "—");
  };
  if (view.kind === "issue")
    return (
      <div
        role="status"
        className="grid min-h-60 place-content-center justify-items-center gap-3 p-6 text-center"
      >
        <p>{l(view.issue)}</p>
        {recover && settings.variant !== "table" && (
          <Button variant="outline" onClick={recover}>
            {l("table")}
          </Button>
        )}
      </div>
    );
  if (view.kind === "table" || view.kind === "pivot") {
    const result = view.kind === "pivot" ? view : data;
    const configured =
      settings.variant === "table"
        ? settings.table.map((item) => ({
            ...item,
            index: resolve(result.columns, item.field),
          }))
        : [];
    const included = new Set(configured.map(({ index }) => index));
    const presentation = [
      ...configured.filter((item) => !item.hidden),
      ...result.columns.flatMap((_, index) =>
        included.has(index) ? [] : [{ index, rule: undefined }],
      ),
    ].map((item) => ({
      ...item,
      render: (value: unknown) => cell(value, result.columns[item.index].type),
      highlight: (value: unknown) =>
        !!item.rule &&
        typeof value === "number" &&
        (item.rule.operator === "gte"
          ? value >= item.rule.value
          : value <= item.rule.value),
    }));
    return (
      <ResultTable
        result={result}
        presentation={presentation}
        height={height}
      />
    );
  }
  if (view.kind === "kpi") {
    const state =
      view.value === null
        ? "unavailable"
        : view.value === 0
          ? "zero"
          : view.value > 0
            ? "positive"
            : "negative";
    const previous = view.previous;
    const change =
      view.value !== null && previous != null && previous > 0
        ? (view.value - previous) / previous
        : undefined;
    return (
      <div
        className="grid place-content-center gap-3 text-center"
        style={{ minHeight: height }}
      >
        <output className="break-all text-5xl font-semibold tabular-nums text-foreground md:text-6xl">
          {view.value === null ? "—" : format(view.value)}
        </output>
        <span className="text-sm text-muted-foreground">{l(state)}</span>
        {previous !== undefined && (
          <p className="text-sm text-muted-foreground">
            {l("previous")} · {previous === null ? "—" : format(previous)}
            {change !== undefined &&
              Number.isFinite(change) &&
              " · " +
                localizedNumber(locale, {
                  style: "percent",
                  signDisplay: "exceptZero",
                  maximumFractionDigits: 1,
                })(change)}
          </p>
        )}
      </div>
    );
  }
  const fallback = (
    <div
      role="alert"
      className="grid min-h-60 place-content-center justify-items-center gap-3"
    >
      <p>{l("renderError")}</p>
      <div className="flex gap-2">
        <Button
          variant="outline"
          onClick={() => {
            setFailed(false);
            setAttempt((n) => n + 1);
          }}
        >
          {t("retry")}
        </Button>
        {recover && (
          <Button variant="outline" onClick={recover}>
            {l("table")}
          </Button>
        )}
      </div>
    </div>
  );
  return (
    <RenderBoundary key={attempt + ":" + settings.variant} fallback={fallback}>
      <Suspense
        fallback={
          <div role="status" className="grid min-h-60 place-content-center">
            {t("loading")}
          </div>
        }
      >
        {failed ? (
          fallback
        ) : (
          <Chart
            data={view}
            settings={settings}
            locale={locale}
            theme={theme}
            height={height}
            title={title}
            onError={failChart}
          />
        )}
      </Suspense>
    </RenderBoundary>
  );
}
