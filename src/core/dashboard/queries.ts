import { queryOptions, type QueryClient } from "@tanstack/react-query";
import { listDashboards, readDashboard, type DashboardOut } from "@/shared/api";

export const dashboardList = (userId: string) =>
  queryOptions({
    queryKey: ["dashboards", userId],
    queryFn: ({ signal }) => listDashboards(undefined, { signal }),
  });
export const dashboardDetail = (userId: string, id: string) =>
  queryOptions({
    queryKey: ["dashboard", userId, id],
    queryFn: ({ signal }) => readDashboard(id, { signal }),
  });
export function reconcile(
  client: QueryClient,
  userId: string,
  dashboard: DashboardOut,
) {
  client.setQueryData(
    dashboardDetail(userId, dashboard.id).queryKey,
    dashboard,
  );
  invalidateDashboards(client);
}

export function invalidateDashboards(client: QueryClient) {
  for (const key of [
    "dashboards",
    "collection",
    "collections",
    "home",
    "navigation",
    "search",
  ])
    void client.invalidateQueries({ queryKey: [key] });
}
