import { lazy, Suspense, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { restore } from "@/core/visualization";
import { Problem, ResultMetadata } from "@/core/query";
import { executeCard } from "@/core/dashboard/execution";
import type { ActiveFilters } from "@/core/dashboard";
import { useDashboardLabels } from "@/modules/dashboard-builder/entry";
import { HttpError, type CardOut } from "@/shared/api";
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
};
export function DashboardPreview({
  dashboardId,
  userId,
  card,
  filters,
  cycle,
  height,
}: PreviewProps) {
  const { t, l, locale } = useDashboardLabels();
  const { resolved: theme } = useTheme();
  const [terminal, setTerminal] = useState<HttpError>();
  const result = useQuery({
    queryKey: [
      "dashboard-card",
      userId,
      dashboardId,
      card.id,
      card.question_id,
      card.filter_mappings,
      filters,
      cycle,
    ],
    queryFn: async ({ signal }) => {
      try {
        return await executeCard(
          dashboardId,
          card.id,
          filters,
          signal,
          cycle === 0,
        );
      } catch (error) {
        if (
          error instanceof HttpError &&
          [401, 403, 404].includes(error.status ?? 0)
        )
          setTerminal(error);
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
  const error = terminal ?? result.error;
  const denied =
    error instanceof HttpError && [401, 403, 404].includes(error.status ?? 0);
  const data = denied ? undefined : result.data;
  if (!card.question)
    return <p className="p-3 text-muted-foreground">{l("unavailable")}</p>;
  const { settings, invalid } = restore(card.question);
  return (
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
          <ResultMetadata data={data} />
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
                title={card.question.name}
                height={Math.max(100, height - 54)}
              />
            </Suspense>
          )}
        </>
      )}
    </div>
  );
}
