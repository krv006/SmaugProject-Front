import { useMemo, useState } from "react";
import {
  BarChart3,
  ChevronDown,
  Maximize2,
  PanelRight,
  Table2,
} from "lucide-react";
import {
  backendType,
  infer,
  localizedNumber,
  prepare,
  suggest,
  variants,
  type Variant,
} from "@/core/visualization";
import type { VisualizationSlot } from "@/core/query";
import { Problem, ResultTable } from "@/core/query";
import { useTheme } from "@/shared/theme";
import { Button } from "@/shared/ui/button";
import { Alert } from "@/shared/ui/feedback";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { useVizLabels } from "../model/labels";
import { VisualizationRenderer } from "./components/visualization-renderer";
import { DataSettings } from "./settings/data-settings";
import { AppearanceSettings } from "./settings/appearance-settings";

const emptyColumns: NonNullable<
  Parameters<VisualizationSlot>[0]["result"]
>["data"]["columns"] = [];

export function VisualizationWorkspace({
  title,
  result,
  settings,
  prepared,
  update,
  invalid,
  unsavable,
  failure,
  stale,
  running,
  canRun,
  run,
  cancel,
  close,
}: Parameters<VisualizationSlot>[0]) {
  const { l, locale, t } = useVizLabels();
  const number = useMemo(() => localizedNumber(locale, {}), [locale]);
  const [tab, setTab] = useState<"data" | "display" | "format">("data");
  const [picker, setPicker] = useState(false);
  const [panel, setPanel] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [reset, setReset] = useState(false);
  const [raw, showRaw] = useState(false);
  const { resolved: theme } = useTheme();
  const data = result?.data;
  const columns = data?.columns ?? emptyColumns;
  const suggested = useMemo(
    () => data && suggest(data, data.suggested_viz),
    [data],
  );

  const candidates = useMemo(
    () =>
      picker && data
        ? variants.map((variant) => {
            const view = prepare(data, infer(variant, data.columns));
            return view.kind === "issue" ? view.issue : undefined;
          })
        : [],
    [data, picker],
  );
  const previewTitle = settings.display.title || title || l(settings.variant);
  const select = (variant: Variant) => {
    if (variant !== settings.variant || invalid) {
      const next =
        !invalid && backendType[variant] === backendType[settings.variant]
          ? { ...settings, variant }
          : infer(variant, columns);
      update({
        ...next,
        table: settings.table,
        display: settings.display,
        format: settings.format,
        colors: settings.colors,
      });
    }
    setPicker(false);
  };
  const renderer = (height: number) =>
    data && (
      <VisualizationRenderer
        data={data}
        settings={settings}
        prepared={prepared}
        locale={locale}
        theme={theme}
        height={height}
        title={previewTitle}
        recover={() => select("table")}
      />
    );
  return (
    <section
      className="flex min-h-0 min-w-0 flex-1 flex-col overflow-auto"
      aria-label={l("visualization")}
      onKeyDown={(e) => {
        if (
          e.key === "Escape" &&
          !picker &&
          !expanded &&
          !reset &&
          !e.defaultPrevented
        )
          close();
      }}
    >
      <nav
        aria-label={l("visualization")}
        className="flex shrink-0 items-center gap-1 border-b bg-surface px-3"
      >
        <Button variant="ghost" onClick={close}>
          {l("query")}
        </Button>
        <Button
          variant="ghost"
          aria-pressed={raw}
          onClick={() => showRaw(true)}
        >
          {l("results")}
        </Button>
        <Button
          variant="ghost"
          aria-pressed={!raw}
          onClick={() => showRaw(false)}
          className={!raw ? "text-primary" : undefined}
        >
          {l("visualization")}
        </Button>
      </nav>
      {raw ? (
        <div className="min-w-0 p-4">
          {data ? <ResultTable result={data} /> : l("pending")}
        </div>
      ) : (
        <div className="grid min-w-0 flex-1 lg:grid-cols-[minmax(0,1fr)_auto]">
          <div className="min-w-0 space-y-3 p-4 lg:p-5">
            {failure != null && (
              <Problem error={failure} retry={canRun ? run : undefined} />
            )}
            {unsavable && prepared?.kind !== "issue" && (
              <Alert tone="warning">{l("saveInvalid")}</Alert>
            )}
            {running && (
              <Alert tone="info">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p role="status">{l("running")}</p>
                  {cancel && (
                    <Button size="sm" variant="outline" onClick={cancel}>
                      {l("cancelQuery")}
                    </Button>
                  )}
                </div>
              </Alert>
            )}
            {stale && data && (
              <Alert tone="warning">
                <div className="flex flex-wrap items-center gap-2">
                  <span>{l("stale")}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!canRun}
                    onClick={run}
                  >
                    {l("again")}
                  </Button>
                </div>
              </Alert>
            )}
            {invalid && (
              <Alert tone="warning">
                <div className="flex flex-wrap items-center gap-2">
                  <span>{l("invalid")}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setReset(true)}
                  >
                    {l("reset")}
                  </Button>
                </div>
              </Alert>
            )}
            {result?.selection && <Alert tone="info">{l("selection")}</Alert>}
            {data?.truncated && <Alert tone="warning">{l("truncated")}</Alert>}
            <article className="min-w-0 rounded-lg border bg-surface">
              <header className="flex flex-wrap items-start justify-between gap-2 border-b px-4 py-3">
                <div className="min-w-0">
                  <h2 className="break-words font-semibold">{previewTitle}</h2>
                  {data && (
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {number(data.row_count)} · {number(data.duration_ms)} ms
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {!panel && (
                    <Button
                      variant="outline"
                      size="icon"
                      aria-label={l("settings")}
                      onClick={() => setPanel(true)}
                    >
                      <PanelRight />
                    </Button>
                  )}
                  {data && prepared?.kind !== "issue" && (
                    <Button
                      variant="outline"
                      size="icon"
                      aria-label={l("expand")}
                      onClick={() => setExpanded(true)}
                    >
                      <Maximize2 />
                    </Button>
                  )}
                </div>
              </header>
              {data ? (
                <div className="px-3 py-2">
                  {expanded ? null : renderer(420)}
                </div>
              ) : (
                <div className="grid min-h-80 place-content-center justify-items-center gap-3 p-6 text-center text-muted-foreground">
                  <BarChart3 className="size-8 text-primary" />
                  <p>{l(running ? "running" : "pending")}</p>
                  {!running && (
                    <Button disabled={!canRun} onClick={run}>
                      {l("run")}
                    </Button>
                  )}
                </div>
              )}
            </article>
          </div>
          {panel && (
            <aside className="min-w-0 border-t bg-surface lg:w-[320px] lg:border-t-0 lg:border-l">
              <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
                <h2 className="font-semibold">{l("settings")}</h2>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={l("collapse")}
                  onClick={() => setPanel(false)}
                >
                  <PanelRight />
                </Button>
              </div>
              <div className="space-y-3 px-4 py-3">
                <Popover open={picker} onOpenChange={setPicker}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      aria-label={l("picker")}
                      className="w-full justify-between"
                    >
                      {l(settings.variant)} <ChevronDown />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent
                    align="end"
                    className="max-h-[65vh] w-[310px] overflow-auto"
                  >
                    <h3 className="mb-2 font-semibold">{l("picker")}</h3>
                    <div className="grid gap-1">
                      {variants.map((variant, index) => (
                        <Button
                          key={variant}
                          variant={
                            settings.variant === variant ? "secondary" : "ghost"
                          }
                          aria-pressed={settings.variant === variant}
                          className="h-auto min-h-8 justify-start gap-2 whitespace-normal py-1 text-start"
                          onClick={() => select(variant)}
                        >
                          {variant === "table" || variant === "pivot" ? (
                            <Table2 />
                          ) : (
                            <BarChart3 />
                          )}
                          <span>
                            {l(variant)}
                            {candidates[index] && (
                              <small className="block text-muted-foreground">
                                {l(candidates[index]!)}
                              </small>
                            )}
                          </span>
                        </Button>
                      ))}
                    </div>
                  </PopoverContent>
                </Popover>
                {suggested && suggested.variant !== "table" && (
                  <p className="text-xs text-muted-foreground">
                    {l("suggestion")} · {l(suggested.variant)}
                  </p>
                )}
                <div className="flex gap-1 border-b">
                  {(["data", "display", "format"] as const).map((item) => (
                    <Button
                      key={item}
                      variant="ghost"
                      aria-pressed={tab === item}
                      className={
                        tab === item
                          ? "rounded-b-none border-b-2 border-primary text-primary"
                          : undefined
                      }
                      onClick={() => setTab(item)}
                    >
                      {l(item)}
                    </Button>
                  ))}
                </div>
                {!invalid &&
                  (tab === "data" ? (
                    <DataSettings
                      columns={columns}
                      settings={settings}
                      update={update}
                    />
                  ) : (
                    <AppearanceSettings
                      tab={tab}
                      settings={settings}
                      update={update}
                      prepared={prepared}
                    />
                  ))}
                <Button
                  variant="ghost"
                  className="mt-2"
                  onClick={() => setReset(true)}
                >
                  {l("reset")}
                </Button>
              </div>
            </aside>
          )}
        </div>
      )}
      <Dialog open={expanded} onOpenChange={setExpanded}>
        <DialogContent className="max-h-[90vh] overflow-auto sm:max-w-[min(1100px,92vw)]">
          <DialogTitle>{previewTitle}</DialogTitle>
          <DialogDescription>{l("visualization")}</DialogDescription>
          {expanded && renderer(480)}
        </DialogContent>
      </Dialog>
      <Dialog open={reset} onOpenChange={setReset}>
        <DialogContent>
          <DialogTitle>{l("reset")}</DialogTitle>
          <DialogDescription>{l("confirmReset")}</DialogDescription>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setReset(false)}>
              {t("cancel")}
            </Button>
            <Button
              onClick={() => {
                update(suggested ?? infer("table", columns));
                setReset(false);
              }}
            >
              {l("reset")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
