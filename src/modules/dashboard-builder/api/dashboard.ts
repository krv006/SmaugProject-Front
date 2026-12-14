import { queryOptions } from "@tanstack/react-query";
import { listQuestions } from "@/shared/api";
export { dashboardList, dashboardDetail, reconcile } from "@/core/dashboard";
export const dashboardQuestions = (userId: string) =>
  queryOptions({
    queryKey: ["questions", userId],
    queryFn: ({ signal }) => listQuestions(undefined, { signal }),
  });
