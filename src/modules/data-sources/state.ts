import { useEffect } from "react";
import {
  useIsMutating,
  useQuery,
  useQueryClient,
  useMutation,
  type QueryClient,
} from "@tanstack/react-query";
import {
  syncDataSource,
  type ConnectionCheckOut,
  type DataSourceOut,
  type JobStatus,
} from "@/shared/api";
import { jobQuery } from "@/shared/api/job-query";
import type { Source } from "./model";

export const sourceKey = (id: string) => ["source", id];
export function refresh(client: QueryClient, id: string) {
  void client.invalidateQueries({ queryKey: ["data-sources"] });
  void client.invalidateQueries({ queryKey: sourceKey(id) });
}
export type Check = Pick<
  ConnectionCheckOut,
  "ok" | "read_only" | "server_version"
>;
export function remember(client: QueryClient, s: Source, check: Check) {
  client.setQueryData(["connection", s.id], {
    version: s.updated_at,
    ok: check.ok,
    read_only: check.read_only,
    server_version: check.server_version,
  });
}
export function useCheck(s: Source) {
  const { data } = useQuery<Check & { version: string }>({
    queryKey: ["connection", s.id],
    enabled: false,
    staleTime: 60000,
  });
  return data?.version === s.updated_at ? data : undefined;
}
export function active(status?: JobStatus) {
  return status === "queued" || status === "running";
}
export function track(client: QueryClient, id: string, job: string) {
  client.setQueryData(["sync", id], job);
}
export function useSync(source: DataSourceOut) {
  const { id } = source;
  const client = useQueryClient();
  const { data: jobId } = useQuery<string | null>({
    queryKey: ["sync", id],
    enabled: false,
  });
  const pending = useIsMutating({ mutationKey: ["sync-source", id] }) > 0;
  const job = useQuery(jobQuery(jobId));
  const status = jobId ? (job.data?.status ?? "queued") : source.sync_status;
  useEffect(() => {
    if (jobId && (status === "success" || status === "failed")) {
      client.setQueryData(["sync", id], null);
      refresh(client, id);
    }
  }, [client, id, status, jobId]);
  const mutation = useMutation({
    mutationKey: ["sync-source", id],
    mutationFn: () => syncDataSource(id),
    onSuccess: (r) => track(client, id, r.job_id),
  });
  return {
    status: status === "success" ? ("ok" as const) : status,
    busy: !!jobId || status === "running" || pending,
    tracked: !!jobId,
    progress: job.data?.progress,
    error: job.error ?? mutation.error,
    retry: job.error ? () => void job.refetch() : mutation.mutate,
    start: mutation.mutate,
  };
}
