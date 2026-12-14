import { lazy, Suspense, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { restore } from "@/core/visualization";
import { Problem, ResultMetadata } from "@/core/query";
import { executeCard, useDashboardLabels } from "@/core/dashboard";
import type { ActiveFilters } from "@/core/dashboard";
import { CardWorkspace } from "@/modules/dashboard-viewer";
import { HttpError, type CardOut, type RunOut } from "@/shared/api";
import { Alert } from "@/shared/ui/feedback";
import { useTheme } from "@/shared/theme";

const Renderer = lazy(async () => ({
  default: (await import("@/modules/visualization")).VisualizationRenderer,
}));
export type PreviewProps = {
  dashboardId: string;
  userId: string;
  card: CardOut;
  filters: ActiveFilters;
  cycle: number;
  height: number;
  viewer?: boolean;
};
export function DashboardPreview({
  dashboardId,
  userId,
  card,
  filters,
  cycle,
  height,
  viewer = false,
}: PreviewProps) {
  const { t, l, locale } = useDashboardLabels();
  const { resolved: theme } = useTheme();
  const [terminal, setTerminal] = useState<{
    error: HttpError;
    cycle: number;
    filters: ActiveFilters;
  }>();
  const [last, setLast] = useState<RunOut>();
  const deny = (error: HttpError) => {
    setTerminal({ error, cycle, filters });
    setLast(undefined);
  };
  const [revision, setRevision] = useState(0);
  const result = useQuery({
    queryKey: [
      "dashboard-card",
      userId,
      dashboardId,
      card.id,
      card.question_id,
      card.filter_mappings,
      terminal?.filters ?? filters,
      terminal?.cycle ?? cycle,
      revision,
    ],
    queryFn: async ({ signal }) => {
      try {
        const data = await executeCard(
          dashboardId,
          card.id,
          filters,
          signal,
          cycle === 0 && revision === 0,
        );
        if (!signal.aborted) setLast(data);
        return data;
      } catch (error) {
        if (
          !signal.aborted &&
          error instanceof HttpError &&
          [401, 403, 404].includes(error.status ?? 0)
        )
          deny(error);
        throw error;
      }
    },
    enabled: !!card.question && !terminal,
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    placeholderData: (previous) => previous,
  });
  const error = terminal?.error ?? result.error;
  const denied =
    error instanceof HttpError && [401, 403, 404].includes(error.status ?? 0);
  const data = denied ? undefined : (result.data ?? last);
  const question = card.question;
  if (!question)
    return <p className="p-3 text-muted-foreground">{l("unavailable")}</p>;
  const { settings, invalid } = restore(question);
  const content = (expandedHeight?: number) => (
    <div className="min-w-0 space-y-2 p-2">
      {result.isFetching && <p role="status">{t("loading")}</p>}
      {error && (
        <Problem
          error={error}
          retry={denied ? undefined : () => void result.refetch()}
        />
      )}
      {data && (result.isPlaceholderData || error) && (
        <p role="status">{l("old")}</p>
      )}
      {data && (
        <>
          {(!viewer || expandedHeight || settings.variant !== "kpi") && (
            <ResultMetadata data={data} />
          )}
          {data.truncated && <Alert tone="warning">{l("truncated")}</Alert>}
          {invalid && <Alert tone="warning">{l("invalidSettings")}</Alert>}
          {data.row_count === 0 ? (
            <p>{l("noResults")}</p>
          ) : (
            <Suspense fallback={<p role="status">{t("loading")}</p>}>
              <Renderer
                data={data}
                settings={settings}
                locale={locale}
                theme={theme}
                title={question.name}
                height={expandedHeight ?? Math.max(100, height - 54)}
              />
            </Suspense>
          )}
        </>
      )}
    </div>
  );
  if (!viewer) return content();
  return (
    <CardWorkspace
      dashboardId={dashboardId}
      userId={userId}
      card={card}
      filters={filters}
      busy={result.isFetching}
      ready={
        !!data && !error && !result.isPlaceholderData && !result.isFetching
      }
      canExpand={!!data}
      deny={deny}
      refresh={denied ? undefined : () => setRevision((value) => value + 1)}
      content={content}
    />
  );
}
export function ViewerCard(props: PreviewProps) {
  return <DashboardPreview {...props} viewer />;
}
