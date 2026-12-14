import { queryOptions, type QueryClient } from "@tanstack/react-query";
import {
  listDashboards,
  listQuestions,
  readDashboard,
  type DashboardOut,
} from "@/shared/api";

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
export const dashboardQuestions = (userId: string) =>
  queryOptions({
    queryKey: ["questions", userId],
    queryFn: ({ signal }) => listQuestions(undefined, { signal }),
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
