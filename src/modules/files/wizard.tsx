import { useEffect, useRef, useState } from "react";
import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Link,
  useBeforeUnload,
  useBlocker,
  useSearchParams,
} from "react-router-dom";
import {
  HttpError,
  importFile,
  inspectUpload,
  readFile,
  uploadFile,
  type FileOut,
  type ImportJob,
  type InspectOut,
} from "@/shared/api";
import { jobQuery } from "@/shared/api/job-query";
import { paths, restricted, type Navigation } from "@/modules/navigation";
import { Button } from "@/shared/ui/button";
import { Alert, DataState } from "@/shared/ui/feedback";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";
import {
  FilePicker,
  Loading,
  Problem,
  Sample,
  TransferProgress,
} from "./common";
import { InspectionForm, Mapping } from "./configure";
import { JobCards, registerJobs, terminal } from "./jobs";
import {
  blank,
  draftError,
  fileKey,
  filesKey,
  isExcel,
  jobLinksKey,
  owned,
  savedDraft,
  toSheet,
  type Draft,
  type Inspection,
} from "./model";
import { useFileLabels } from "./labels";

function Unsaved({
  dirty,
  leaving,
}: {
  dirty: boolean;
  leaving: React.RefObject<boolean>;
}) {
  const { l } = useFileLabels();
  const blocker = useBlocker(() => dirty && !leaving.current);
  useBeforeUnload((event) => {
    if (dirty && !leaving.current) event.preventDefault();
  });
  return (
    <AlertDialog
      open={blocker.state === "blocked"}
      onOpenChange={(open) => {
        if (!open && blocker.state === "blocked") blocker.reset();
      }}
    >
      <AlertDialogContent>
        <AlertDialogTitle>{l("unsaved")}</AlertDialogTitle>
        <AlertDialogDescription>{l("desc")}</AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogCancel>{l("cancel")}</AlertDialogCancel>
          <Button variant="destructive" onClick={() => blocker.proceed?.()}>
            {l("discard")}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

const steps = ["upload", "inspect", "configure", "review"] as const;
function Stepper({ current }: { current: (typeof steps)[number] }) {
  const { l } = useFileLabels();
  const index = steps.indexOf(current);
  return (
    <ol className="sticky top-0 z-20 grid grid-cols-4 gap-2 rounded-lg border bg-surface p-3 shadow-sm">
      {steps.map((item, i) => (
        <li
          key={item}
          aria-current={item === current ? "step" : undefined}
          className={
            "flex items-center gap-2 " +
            (i <= index ? "font-medium text-primary" : "text-muted-foreground")
          }
        >
          <span
            className={
              "grid size-6 shrink-0 place-items-center rounded-full font-mono " +
              (i <= index ? "bg-primary-subtle" : "bg-muted")
            }
          >
            {i + 1}
          </span>
          {l(item)}
        </li>
      ))}
    </ol>
  );
}

function Upload({
  nav,
  uploaded,
}: {
  nav: Navigation;
  uploaded: (file: FileOut) => void;
}) {
  const { l } = useFileLabels();
  const client = useQueryClient();
  const [selected, select] = useState<File | null>(
    () => client.getQueryData<File>(["file-staged", nav.user.id]) ?? null,
  );
  const [error, setError] = useState<unknown>();
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number>();
  const request = useRef<AbortController | null>(null);
  const leaving = useRef(false);
  useEffect(
    () =>
      client.removeQueries({
        queryKey: ["file-staged", nav.user.id],
        exact: true,
      }),
    [client, nav.user.id],
  );
  useEffect(() => () => request.current?.abort(), []);
  async function send() {
    if (!selected || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError(undefined);
    setProgress(undefined);
    try {
      const file = await uploadFile(
        { file: selected },
        {
          signal: controller.signal,
          onUploadProgress: ({ loaded, total }) => {
            if (total)
              setProgress(Math.min(100, Math.round((loaded / total) * 100)));
          },
        },
      );
      if (controller.signal.aborted) return;
      client.setQueryData(fileKey(nav.user.id, file.id), file);
      void client.invalidateQueries({ queryKey: filesKey(nav.user.id) });
      leaving.current = true;
      uploaded(file);
    } catch (caught) {
      if (!controller.signal.aborted) setError(caught);
    } finally {
      if (!controller.signal.aborted) setBusy(false);
      request.current = null;
    }
  }
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Stepper current="upload" />
      <section className="space-y-4 rounded-lg border bg-surface p-5">
        <h1 className="page-title">{l("upload")}</h1>
        <FilePicker
          busy={busy}
          selected={selected}
          select={(file) => {
            select(file);
            setError(undefined);
          }}
        />
        {busy && <TransferProgress progress={progress} />}
        {error != null && <Problem error={error} />}
        <footer className="flex justify-between gap-2 border-t pt-4">
          <Button variant="outline" asChild>
            <Link to={paths.files}>{l("cancel")}</Link>
          </Button>
          <Button disabled={!selected || busy} onClick={() => void send()}>
            {l(error ? "retry" : "upload")}
          </Button>
        </footer>
      </section>
      <Unsaved dirty={busy || !!selected} leaving={leaving} />
    </div>
  );
}

const inspectKey = (
  user: string,
  id: string,
  sheet: string,
  settings: Inspection,
) => ["file-inspection", user, id, sheet, settings];
const draftKey = (user: string, id: string) => ["file-draft", user, id];

export function Wizard({ nav }: { nav: Navigation }) {
  const [params, setParams] = useSearchParams();
  const id = params.get("file");
  const file = useQuery({
    queryKey: fileKey(nav.user.id, id ?? ""),
    enabled: !!id,
    queryFn: ({ signal }) => readFile(id!, { signal }),
  });
  const links = useQuery<ImportJob[]>({
    queryKey: jobLinksKey(nav.user.id, id ?? ""),
    enabled: false,
  });
  const { l } = useFileLabels();
  if (!id)
    return (
      <Upload
        nav={nav}
        uploaded={(uploaded) =>
          setParams({ file: uploaded.id }, { replace: true })
        }
      />
    );
  if (file.isPending) return <Loading />;
  if (file.isError)
    return <Problem error={file.error} retry={() => void file.refetch()} />;
  if (!owned(nav.user, file.data))
    return <DataState state="error" title={l("unavailable")} />;
  if (links.data?.length && !params.has("adjust"))
    return <Results nav={nav} jobs={links.data} />;
  if (file.data.table_id || file.data.status === "importing")
    return (
      <DataState state="empty" title={l(file.data.status)}>
        <Button asChild variant="outline">
          <Link to={paths.file.replace(":id", encodeURIComponent(id))}>
            {l("details")}
          </Link>
        </Button>
      </DataState>
    );
  return (
    <Configuration
      key={id}
      nav={nav}
      file={file.data}
      submitted={() => {
        if (params.has("adjust")) setParams({ file: id }, { replace: true });
      }}
    />
  );
}

function Results({ nav, jobs }: { nav: Navigation; jobs: ImportJob[] }) {
  const { l } = useFileLabels();
  const states = useQueries({
    queries: jobs.map((item) => ({
      ...jobQuery(item.job_id),
      refetchInterval: false,
    })),
  });
  const finished = states.every((state) => terminal(state.data));
  const succeeded = states.filter(
    (state) => state.data?.status === "success",
  ).length;
  const title = !finished
    ? "processing"
    : succeeded === jobs.length
      ? "complete"
      : succeeded
        ? "partial"
        : "importFailed";
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <h1 className="page-title">{l(title)}</h1>
      <JobCards jobs={jobs} nav={nav} />
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" asChild>
          <Link to={paths.files}>{l(finished ? "return" : "background")}</Link>
        </Button>
        {finished && (
          <Button asChild>
            <Link to={paths.upload}>{l("another")}</Link>
          </Button>
        )}
      </div>
    </div>
  );
}

function Configuration({
  nav,
  file,
  submitted,
}: {
  nav: Navigation;
  file: FileOut;
  submitted: () => void;
}) {
  const { l } = useFileLabels();
  const client = useQueryClient();
  const user = nav.user.id;
  const excel = isExcel(file.file_type);
  const [phase, setPhase] = useState<"inspect" | "configure" | "review">(
    "inspect",
  );
  const [settingsDirty, setSettingsDirty] = useState(false);
  const [active, setActive] = useState<string>();
  const [selection, setSelection] = useState<string[]>();
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [error, setError] = useState<unknown>();
  const [validation, setValidation] = useState<ReturnType<typeof draftError>>();
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const leaving = useRef(false);
  const cachedDraft = client.getQueryData<Draft>(draftKey(user, file.id));
  const discovery = useQuery({
    queryKey: ["file-workbook", user, file.id],
    enabled: excel,
    queryFn: ({ signal }) => inspectUpload(file.id, blank.settings, { signal }),
  });
  const sheets = excel ? (discovery.data?.sheets ?? []) : [""];
  const current =
    active ??
    (file.sheet && sheets.includes(file.sheet)
      ? file.sheet
      : (discovery.data?.sheet ?? ""));
  const selected = selection ?? (sheets.includes(current) ? [current] : []);
  const fallback = cachedDraft ?? savedDraft(file);
  const base = (sheet: string) =>
    drafts[sheet] ??
    (sheet === (file.sheet ?? "") || sheet === discovery.data?.sheet
      ? fallback
      : blank);
  const draft = base(current);
  const reuseDiscovery =
    discovery.data?.sheet === (current || null) &&
    JSON.stringify(draft.settings) === JSON.stringify(blank.settings);
  const preview = useQuery({
    queryKey: inspectKey(user, file.id, current, draft.settings),
    enabled:
      (!excel || !!discovery.data) &&
      !reuseDiscovery &&
      sheets.includes(current),
    queryFn: ({ signal }) =>
      inspectUpload(
        file.id,
        { ...draft.settings, sheet: current || undefined },
        { signal },
      ),
  });
  const data = reuseDiscovery ? discovery.data : preview.data;
  function sample(sheet: string) {
    if (sheet === current) return data;
    const settings = base(sheet).settings;
    if (
      sheet === discovery.data?.sheet &&
      JSON.stringify(settings) === JSON.stringify(blank.settings)
    )
      return discovery.data;
    return client.getQueryData<InspectOut>(
      inspectKey(user, file.id, sheet, settings),
    );
  }
  function resolved(sheet: string): Draft {
    const item = base(sheet);
    const inspected = sample(sheet);
    return item.columns && !item.signature && inspected
      ? {
          ...item,
          signature: JSON.stringify(
            inspected.columns.map((column) => [
              column.index,
              column.source_name,
            ]),
          ),
        }
      : item;
  }
  function update(next: Draft) {
    setDrafts((previous) => ({ ...previous, [current]: next }));
    setValidation(undefined);
  }
  function validate() {
    if (!selected.length || selected.length > 50) {
      setValidation("sheetLimit");
      return false;
    }
    const names = new Set<string>();
    for (const sheet of selected) {
      const item = resolved(sheet);
      const issue =
        draftError(item, sample(sheet)) ??
        (item.table && names.has(item.table) ? "duplicate" : undefined);
      if (issue) {
        setValidation(issue);
        setActive(sheet);
        return false;
      }
      if (item.table) names.add(item.table);
    }
    setValidation(undefined);
    return true;
  }
  async function send() {
    if (submitting.current || !validate()) return;
    submitting.current = true;
    setBusy(true);
    setError(undefined);
    try {
      const response = await importFile(file.id, {
        sheets: selected.map((sheet) =>
          toSheet(sheet || null, resolved(sheet)),
        ),
        delimiter: excel ? undefined : draft.settings.delimiter,
        encoding: excel ? undefined : draft.settings.encoding,
      });
      response.jobs.forEach((job, index) =>
        client.setQueryData(
          draftKey(user, job.file_id),
          resolved(selected[index] ?? current),
        ),
      );
      leaving.current = true;
      registerJobs(client, user, file.id, response.jobs);
      submitted();
    } catch (caught) {
      setError(caught);
      if (caught instanceof HttpError) {
        const issue = caught.validationErrors.find(({ loc }) =>
          loc.includes("sheets"),
        );
        const sheet = issue?.loc[(issue.loc.indexOf("sheets") ?? 0) + 1];
        if (typeof sheet === "number" && selected[sheet] !== undefined)
          setActive(selected[sheet]);
      }
      setPhase("configure");
    } finally {
      setBusy(false);
      submitting.current = false;
    }
  }
  if (
    restricted(discovery.error) ||
    restricted(preview.error) ||
    restricted(error)
  )
    return <DataState state="error" title={l("unavailable")} />;
  return (
    <div className="space-y-4" data-density="compact">
      <Stepper current={phase} />
      <h1 className="page-title truncate font-mono" title={file.original_name}>
        {file.original_name}
      </h1>
      {error != null && <Problem error={error} />}
      {discovery.isError ? (
        <Problem
          error={discovery.error}
          retry={() => void discovery.refetch()}
        />
      ) : excel && discovery.isPending ? (
        <Loading />
      ) : (
        <div className="flex min-w-0 gap-4">
          {excel && (
            <aside className="w-[280px] shrink-0 self-start rounded-lg border bg-surface p-3">
              <h2 className="component-title">{l("sheets")}</h2>
              <p className="my-2 text-muted-foreground">
                {l("selected", { count: selected.length })}
              </p>
              <ul className="max-h-80 space-y-0.5 overflow-auto">
                {sheets.map((sheet) => {
                  const checked = selected.includes(sheet);
                  const inspected = sample(sheet);
                  const empty = inspected && !inspected.rows.length;
                  return (
                    <li key={sheet} className="flex min-w-0 items-center gap-1">
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={
                          busy ||
                          (!checked && (!!empty || selected.length >= 50))
                        }
                        aria-label={l("include") + " · " + sheet}
                        className="size-4 shrink-0 accent-primary"
                        onChange={() => {
                          setSelection(
                            checked
                              ? selected.filter((item) => item !== sheet)
                              : [...selected, sheet],
                          );
                          setValidation(undefined);
                        }}
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        title={sheet}
                        aria-current={current === sheet ? "true" : undefined}
                        className="min-w-0 flex-1 justify-start aria-[current=true]:bg-primary-subtle"
                        onClick={() => {
                          setActive(sheet);
                          setValidation(undefined);
                        }}
                      >
                        <span className="truncate font-mono">{sheet}</span>
                      </Button>
                    </li>
                  );
                })}
              </ul>
            </aside>
          )}
          <div className="min-w-0 flex-1 space-y-4">
            {phase === "inspect" && (
              <InspectionForm
                key={current}
                settings={draft.settings}
                delimited={!excel}
                onDirty={setSettingsDirty}
                apply={(settings) => update({ ...draft, settings })}
              />
            )}
            {phase === "review" ? (
              <section className="space-y-3 rounded-lg border bg-surface p-4">
                <h2 className="section-title">{l("review")}</h2>
                <ul className="divide-y">
                  {selected.map((sheet) => {
                    const item = resolved(sheet);
                    const total = sample(sheet)?.columns.length ?? 0;
                    const included =
                      item.columns?.filter((column) => !column.skip).length ??
                      total;
                    return (
                      <li key={sheet} className="grid grid-cols-2 gap-2 py-3">
                        <span className="wrap-anywhere font-mono">
                          {sheet || file.original_name}
                        </span>
                        <span className="wrap-anywhere font-mono">
                          {item.table || l("serverName")}
                        </span>
                        <span className="text-muted-foreground">
                          {l("columns")} · {included} / {total}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ) : preview.isError ? (
              <Problem
                error={preview.error}
                retry={() => void preview.refetch()}
              />
            ) : !data ? (
              <Loading />
            ) : (
              <>
                {phase === "configure" && (
                  <Mapping
                    draft={resolved(current)}
                    sample={data}
                    update={update}
                  />
                )}
                <Sample data={data} />
              </>
            )}
            {validation && <Alert tone="danger">{l(validation)}</Alert>}
          </div>
        </div>
      )}
      <footer className="sticky bottom-0 z-10 flex justify-between gap-2 rounded-lg border bg-surface p-3 shadow-sm">
        {phase === "inspect" ? (
          <Button variant="outline" asChild>
            <Link to={paths.files}>{l("cancel")}</Link>
          </Button>
        ) : (
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => {
              setPhase(phase === "review" ? "configure" : "inspect");
              setValidation(undefined);
            }}
          >
            {l("back")}
          </Button>
        )}
        <Button
          disabled={
            busy ||
            settingsDirty ||
            !data ||
            preview.isFetching ||
            preview.isError ||
            discovery.isError
          }
          onClick={() => {
            if (phase === "review") void send();
            else if (validate())
              setPhase(phase === "inspect" ? "configure" : "review");
          }}
        >
          {l(phase === "review" ? "start" : "next")}
        </Button>
      </footer>
      <Unsaved
        dirty={
          busy || settingsDirty || Object.keys(drafts).length > 0 || !!selection
        }
        leaving={leaving}
      />
    </div>
  );
}
