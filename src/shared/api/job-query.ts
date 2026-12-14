import { queryOptions } from "@tanstack/react-query";
import { readJob } from "./generated/smaug";

export function jobQuery(id?: string | null) {
  return queryOptions({
    queryKey: ["job", id],
    enabled: !!id,
    queryFn: ({ signal }) => readJob(id!, { signal }),
    staleTime: Infinity,
    refetchInterval: (query) =>
      query.state.status !== "error" &&
      (query.state.data?.status === "queued" ||
        query.state.data?.status === "running")
        ? 2000
        : false,
  });
}
