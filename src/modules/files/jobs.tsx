import { useEffect } from "react";
import {
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { jobQuery } from "@/shared/api/job-query";
import { readFile, type ImportJob, type JobOut } from "@/shared/api";
import { paths, type Navigation } from "@/modules/navigation";
import { Button } from "@/shared/ui/button";
import { Alert } from "@/shared/ui/feedback";
import {
  AnalysisLinks,
  detailsPath,
  Problem,
  Status,
  Warnings,
} from "./common";
import { fileKey, filesKey, jobLinksKey, strings } from "./model";
import { useFileLabels } from "./labels";

export function registerJobs(
  client: QueryClient,
  user: string,
  original: string,
  jobs: ImportJob[],
) {
  client.setQueryDefaults(["file-jobs", user], { gcTime: Infinity });
  client.setQueryData(jobLinksKey(user, original), jobs);
  for (const item of jobs)
    if (item.file_id !== original)
      client.setQueryData(jobLinksKey(user, item.file_id), [item]);
  void client.invalidateQueries({ queryKey: filesKey(user) });
}

export function invalidateFile(
  client: QueryClient,
  nav: Navigation,
  id: string,
  sourceChanged: boolean,
) {
  void client.invalidateQueries({ queryKey: filesKey(nav.user.id) });
  void client.invalidateQueries({ queryKey: fileKey(nav.user.id, id) });
  if (sourceChanged) {
    const source = nav.sources.data?.find((item) => item.engine === "files");
    void client.invalidateQueries({ queryKey: ["data-sources", nav.user.id] });
    if (source)
      void client.invalidateQueries({ queryKey: ["source", source.id] });
  }
}

export const terminal = (job?: JobOut) =>
  job?.status === "success" || job?.status === "failed";

export function JobCards({
  jobs,
  nav,
}: {
  jobs: ImportJob[];
  nav: Navigation;
}) {
  return (
    <div className="space-y-3">
      {jobs.map((job) => (
        <JobCard key={job.job_id} job={job} nav={nav} />
      ))}
    </div>
  );
}

function JobCard({ job, nav }: { job: ImportJob; nav: Navigation }) {
  const { l, locale } = useFileLabels();
  const client = useQueryClient();
  const state = useQuery(jobQuery(job.job_id));
  const result = state.data;
  const finished = terminal(result);
  const file = useQuery({
    queryKey: fileKey(nav.user.id, job.file_id),
    enabled: finished,
    queryFn: ({ signal }) => readFile(job.file_id, { signal }),
  });
  useEffect(() => {
    const key = ["file-job-observed", nav.user.id, job.job_id];
    if (!finished || client.getQueryData(key)) return;
    client.setQueryData(key, true);
    invalidateFile(client, nav, job.file_id, result?.status === "success");
  }, [client, nav, job.file_id, job.job_id, finished, result?.status]);
  const details = result?.result.details;
  const missing =
    typeof details === "object" && details && "missing" in details
      ? strings(details.missing)
      : [];
  const extra =
    typeof details === "object" && details && "extra" in details
      ? strings(details.extra)
      : [];
  const tableId = result?.result.table_id;
  const rowCount = result?.result.row_count;
  const changed = result?.result.rows_imported;
  const denied =
    state.isError &&
    state.error &&
    "status" in state.error &&
    [403, 404].includes(Number(state.error.status));
  if (denied)
    return <Problem error={state.error} retry={() => void state.refetch()} />;
  return (
    <section className="space-y-3 rounded-lg border bg-surface p-4">
      {
        <header className="flex items-start justify-between gap-3">
          <Link
            className="min-w-0 truncate font-mono text-primary"
            to={detailsPath(job.file_id)}
            title={job.table_name}
          >
            {job.table_name}
          </Link>
          <Status status={result?.status ?? "queued"} />
        </header>
      }
      {state.isError && (
        <Problem error={state.error} retry={() => void state.refetch()} />
      )}
      {!finished && !state.isError && (
        <progress
          className="h-2 w-full accent-primary"
          max={100}
          aria-label={l(result?.status === "running" ? "running" : "queued")}
          value={
            result?.status === "running" && result.progress > 0
              ? result.progress
              : undefined
          }
        />
      )}
      {result?.status === "success" && (
        <>
          {typeof rowCount === "number" && (
            <p>
              {l("rows")} · {new Intl.NumberFormat(locale).format(rowCount)}
            </p>
          )}
          {typeof changed === "number" && (
            <p className="text-xs text-muted-foreground">
              {l("importedRows", {
                count: new Intl.NumberFormat(locale).format(changed),
              })}
            </p>
          )}
          {file.data && <Warnings warnings={file.data.warnings} />}
          <AnalysisLinks
            nav={nav}
            file={{
              status: "ready",
              table_id:
                typeof tableId === "string"
                  ? tableId
                  : (file.data?.table_id ?? null),
            }}
          />
        </>
      )}
      {result?.status === "failed" &&
        (missing.length || extra.length ? (
          <Alert tone="danger">
            <strong>{l("mismatch")}</strong>
            <div className="mt-2 grid grid-cols-2 gap-3">
              <div className="min-w-0">
                <p>{l("missing")}</p>
                <ul>
                  {missing.map((item) => (
                    <li className="wrap-anywhere font-mono" key={item}>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="min-w-0">
                <p>{l("extra")}</p>
                <ul>
                  {extra.map((item) => (
                    <li className="wrap-anywhere font-mono" key={item}>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Alert>
        ) : (
          <Alert tone="danger">{l("importFailed")}</Alert>
        ))}
      {result?.status === "failed" && file.data?.status === "failed" && (
        <Button asChild variant="outline" size="sm">
          <Link
            to={
              paths.upload +
              "?" +
              new URLSearchParams({ file: job.file_id, adjust: "1" })
            }
          >
            {l("adjust")}
          </Link>
        </Button>
      )}
    </section>
  );
}
