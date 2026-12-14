import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Ellipsis, FileSpreadsheet, Plus } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { paths, restricted, type Navigation } from "@/modules/navigation";
import {
  appendFile,
  deleteFile,
  listFiles,
  readFile,
  readSchema,
  replaceFile,
  type FileOut,
  type ImportJob,
} from "@/shared/api";
import { jobQuery } from "@/shared/api/job-query";
import { formatDate } from "@/modules/data-explorer";
import { Alert, DataState } from "@/shared/ui/feedback";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@/shared/ui/dialog";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import {
  AnalysisLinks,
  analysisTarget,
  detailsPath,
  FilePicker,
  Loading,
  Problem,
  Status,
  TransferProgress,
  Warnings,
} from "./common";
import { invalidateFile, JobCards, registerJobs } from "./jobs";
import {
  fileKey,
  filesKey,
  fileSize,
  formats,
  jobLinksKey,
  owned,
} from "./model";
import { useFileLabels } from "./labels";

export function FileList({ nav }: { nav: Navigation }) {
  const { l, locale } = useFileLabels();
  const [search, setSearch] = useState("");
  const [format, setFormat] = useState("");
  const [status, setStatus] = useState("");
  const [action, setAction] = useState<{ file: FileOut; mode: Mode }>();
  const [dropped, setDropped] = useState<File | null>(null);
  const client = useQueryClient();
  const navigation = useNavigate();
  const files = useQuery({
    queryKey: filesKey(nav.user.id),
    queryFn: ({ signal }) => listFiles({ signal }),
    refetchInterval: (query) =>
      query.state.status !== "error" &&
      query.state.data?.some((file) => file.status === "importing")
        ? 3000
        : false,
  });
  const filtered = files.data?.filter(
    (file) =>
      (!format || file.file_type === format) &&
      (!status || file.status === status) &&
      [file.original_name, file.table_name ?? ""].some((value) =>
        value.toLowerCase().includes(search.trim().toLowerCase()),
      ),
  );
  const selectStyle =
    "h-9 rounded-md border border-input bg-surface px-3 focus-visible:outline-ring";
  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h1 className="page-title">{l("title")}</h1>
          <p className="mt-1 text-muted-foreground">{l("desc")}</p>
        </div>
        <Button asChild>
          <Link to={paths.upload}>
            <Plus />
            {l("upload")}
          </Link>
        </Button>
      </header>
      {files.isPending ? (
        <Loading />
      ) : files.isError ? (
        <Problem error={files.error} retry={() => void files.refetch()} />
      ) : !files.data.length ? (
        <section className="space-y-3 rounded-lg border bg-surface p-4">
          <DataState state="empty" title={l("empty")} />
          <FilePicker selected={dropped} select={setDropped} busy={false} />
          <div className="flex justify-center">
            <Button
              disabled={!dropped}
              onClick={() => {
                client.setQueryData(["file-staged", nav.user.id], dropped);
                void navigation(paths.upload);
              }}
            >
              {l("next")}
            </Button>
          </div>
        </section>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              className="max-w-xs"
              aria-label={l("search")}
              placeholder={l("search")}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <select
              aria-label={l("format")}
              className={selectStyle}
              value={format}
              onChange={(event) => setFormat(event.target.value)}
            >
              <option value="">
                {l("format")} · {l("all")}
              </option>
              {formats.map((item) => (
                <option key={item} value={item}>
                  {item.toUpperCase()}
                </option>
              ))}
            </select>
            <select
              aria-label={l("status")}
              className={selectStyle}
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="">
                {l("status")} · {l("all")}
              </option>
              {(["uploaded", "importing", "ready", "failed"] as const).map(
                (item) => (
                  <option key={item} value={item}>
                    {l(item)}
                  </option>
                ),
              )}
            </select>
          </div>
          {!filtered?.length ? (
            <DataState state="empty" title={l("noMatch")}>
              <Button
                variant="outline"
                onClick={() => {
                  setSearch("");
                  setFormat("");
                  setStatus("");
                }}
              >
                {l("clear")}
              </Button>
            </DataState>
          ) : (
            <div className="overflow-hidden rounded-lg border bg-surface">
              <Table density="standard" className="min-w-[800px]">
                <TableHeader className="bg-muted">
                  <TableRow>
                    {(
                      [
                        "name",
                        "table",
                        "size",
                        "status",
                        "created",
                        "owner",
                        "operations",
                      ] as const
                    ).map((item) => (
                      <TableHead key={item} scope="col">
                        {l(item)}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((file) => (
                    <TableRow key={file.id}>
                      <TableCell>
                        <Link
                          className="flex max-w-64 items-center gap-2 text-primary"
                          to={detailsPath(file.id)}
                          title={file.original_name}
                        >
                          <FileSpreadsheet
                            aria-hidden
                            className="size-4 shrink-0"
                          />
                          <span className="truncate font-mono">
                            {file.original_name}
                          </span>
                        </Link>
                        <span className="pl-6 text-xs text-muted-foreground">
                          {file.file_type.toUpperCase()}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span
                          className="block max-w-40 truncate font-mono"
                          title={file.table_name ?? undefined}
                        >
                          {file.table_name ?? "—"}
                        </span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-mono">
                        {fileSize(file.size_bytes, locale)}
                      </TableCell>
                      <TableCell>
                        <Status status={file.status} />
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-mono">
                        {formatDate(file.created_at, false)}
                      </TableCell>
                      <TableCell>
                        <span
                          className="block max-w-28 truncate font-mono"
                          title={file.uploaded_by ?? undefined}
                        >
                          {file.uploaded_by ?? "—"}
                        </span>
                      </TableCell>
                      <TableCell>
                        <RowActions
                          nav={nav}
                          file={file}
                          open={(mode) => setAction({ file, mode })}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </>
      )}
      {action && (
        <Operation
          nav={nav}
          file={action.file}
          mode={action.mode}
          close={() => setAction(undefined)}
        />
      )}
    </div>
  );
}

type Mode = "replace" | "append" | "delete";
function RowActions({
  nav,
  file,
  open,
}: {
  nav: Navigation;
  file: FileOut;
  open: (mode: Mode) => void;
}) {
  const { l } = useFileLabels();
  const target = analysisTarget(nav, file);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={l("operations") + " · " + file.original_name}
        >
          <Ellipsis />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem asChild>
          <Link to={detailsPath(file.id)}>{l("details")}</Link>
        </DropdownMenuItem>
        {target && (
          <>
            <DropdownMenuItem asChild>
              <Link to={paths.explorer + target}>{l("explore")}</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to={paths.visual + target}>{l("question")}</Link>
            </DropdownMenuItem>
          </>
        )}
        {owned(nav.user, file) && file.status !== "importing" && (
          <>
            {file.status === "ready" && file.table_id && (
              <>
                <DropdownMenuItem onSelect={() => open("replace")}>
                  {l("replace")}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => open("append")}>
                  {l("append")}
                </DropdownMenuItem>
              </>
            )}
            <DropdownMenuItem
              onSelect={() => open("delete")}
              className="text-danger"
            >
              {l("delete")}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function FileDetail({ nav, id }: { nav: Navigation; id: string }) {
  const { l, locale } = useFileLabels();
  const navigate = useNavigate();
  const [action, setAction] = useState<Mode>();
  const links = useQuery<ImportJob[]>({
    queryKey: jobLinksKey(nav.user.id, id),
    enabled: false,
  });
  const last = useQuery(
    jobQuery(links.data?.find((job) => job.file_id === id)?.job_id),
  );
  const file = useQuery({
    queryKey: fileKey(nav.user.id, id),
    queryFn: ({ signal }) => readFile(id, { signal }),
    refetchInterval: (query) =>
      !links.data?.length &&
      query.state.status !== "error" &&
      query.state.data?.status === "importing"
        ? 3000
        : false,
  });
  const source = nav.sources.isError
    ? undefined
    : nav.sources.data?.find(
        (item) => item.engine === "files" && item.access_level !== "none",
      );
  const schema = useQuery({
    queryKey: ["source", source?.id, "explorer", nav.user.id, "schema"],
    enabled: !!source && !!file.data?.table_id && !file.isError,
    queryFn: ({ signal }) => readSchema(source!.id, { signal }),
  });
  if (file.isPending) return <Loading />;
  if (file.isError)
    return <Problem error={file.error} retry={() => void file.refetch()} />;
  const item = file.data;
  const table = !schema.isError
    ? schema.data?.schemas
        .flatMap((branch) => branch.tables)
        .find((entry) => entry.id === item.table_id)
    : undefined;
  const busy =
    item.status === "importing" ||
    (!!links.data?.length &&
      (last.isPending ||
        last.data?.status === "queued" ||
        last.data?.status === "running"));
  const canEdit = owned(nav.user, item);
  const facts = [
    [l("format"), item.file_type.toUpperCase()],
    [l("size"), fileSize(item.size_bytes, locale)],
    [l("owner"), item.uploaded_by ?? "—"],
    [l("created"), formatDate(item.created_at, true)],
    [l("updated"), formatDate(item.updated_at, true)],
    [l("sheet"), item.sheet ?? "—"],
  ];
  const settings = item.import_options;
  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h1
            className="page-title mb-2 truncate font-mono"
            title={item.original_name}
          >
            {item.original_name}
          </h1>
          <Status status={item.status} />
        </div>
        {canEdit && !busy && (
          <div className="flex flex-wrap gap-2">
            {item.status === "ready" && item.table_id && (
              <>
                <Button variant="outline" onClick={() => setAction("replace")}>
                  {l("replace")}
                </Button>
                <Button variant="outline" onClick={() => setAction("append")}>
                  {l("append")}
                </Button>
              </>
            )}
            {(item.status === "uploaded" || item.status === "failed") && (
              <Button asChild>
                <Link
                  to={
                    paths.upload +
                    "?" +
                    new URLSearchParams({ file: id, adjust: "1" })
                  }
                >
                  {l("adjust")}
                </Link>
              </Button>
            )}
            <Button
              variant="outline"
              className="text-danger"
              onClick={() => setAction("delete")}
            >
              {l("delete")}
            </Button>
          </div>
        )}
      </header>
      <dl className="grid grid-cols-3 gap-4 rounded-lg border bg-surface p-4">
        {facts.map(([label, value]) => (
          <div className="min-w-0" key={label}>
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="wrap-anywhere font-mono">{value}</dd>
          </div>
        ))}
      </dl>
      {item.error && !links.data?.length && (
        <Alert tone="warning">{l("importFailed")}</Alert>
      )}
      <section className="space-y-3 rounded-lg border bg-surface p-4">
        <h2 className="section-title">{l("table")}</h2>
        <p className="wrap-anywhere font-mono">{item.table_name ?? "—"}</p>
        <AnalysisLinks nav={nav} file={item} />
        <p>
          {l("rows")} ·{" "}
          {item.row_count == null
            ? "—"
            : new Intl.NumberFormat(locale).format(item.row_count)}
          {table && " · " + l("columns") + " · " + table.columns.length}
        </p>
        {schema.isError && !restricted(schema.error) && (
          <Problem error={schema.error} retry={() => void schema.refetch()} />
        )}
        {table && (
          <Table density="compact">
            <TableHeader>
              <TableRow>
                <TableHead>{l("target")}</TableHead>
                <TableHead>{l("type")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {table.columns.map((column) => (
                <TableRow key={column.id}>
                  <TableCell className="wrap-anywhere font-mono">
                    {column.name}
                  </TableCell>
                  <TableCell className="font-mono">{column.db_type}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>
      <section className="space-y-2 rounded-lg border bg-surface p-4">
        <h2 className="section-title">{l("advance")}</h2>
        {Object.keys(settings).length ? (
          <dl className="grid grid-cols-2 gap-2">
            {(
              ["header_row", "skip_rows", "delimiter", "encoding"] as const
            ).map((key, index) => {
              const value = settings[key];
              return (
                <div key={key}>
                  <dt className="text-muted-foreground">
                    {l(
                      (["header", "skip", "delimiter", "encoding"] as const)[
                        index
                      ],
                    )}
                  </dt>
                  <dd className="font-mono">
                    {typeof value === "number" || typeof value === "string"
                      ? value === "\t"
                        ? l("tab")
                        : value
                      : "—"}
                  </dd>
                </div>
              );
            })}
          </dl>
        ) : (
          <p className="text-muted-foreground">{l("noConfig")}</p>
        )}
      </section>
      <Warnings warnings={item.warnings} />
      {links.data?.length ? <JobCards jobs={links.data} nav={nav} /> : null}
      {action && (
        <Operation
          nav={nav}
          file={item}
          mode={action}
          close={() => setAction(undefined)}
          deleted={() => void navigate(paths.files, { replace: true })}
        />
      )}
    </div>
  );
}

function Operation({
  nav,
  file,
  mode,
  close,
  deleted,
}: {
  nav: Navigation;
  file: FileOut;
  mode: Mode;
  close: () => void;
  deleted?: () => void;
}) {
  const { l } = useFileLabels();
  const client = useQueryClient();
  const navigate = useNavigate();
  const [selected, setSelected] = useState<File | null>(null);
  const [error, setError] = useState<unknown>();
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number>();
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);
  async function submit() {
    if (pending.current || (mode !== "delete" && !selected)) return;
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setError(undefined);
    setProgress(undefined);
    try {
      if (mode === "delete") {
        await deleteFile(file.id);
        invalidateFile(client, nav, file.id, !!file.table_id);
        client.removeQueries({ queryKey: jobLinksKey(nav.user.id, file.id) });
        close();
        deleted?.();
      } else if (selected) {
        const send = mode === "replace" ? replaceFile : appendFile;
        const job = await send(
          file.id,
          { file: selected },
          {
            signal: controller.signal,
            onUploadProgress: ({ loaded, total }) => {
              if (total)
                setProgress(Math.min(100, Math.round((loaded / total) * 100)));
            },
          },
        );
        registerJobs(client, nav.user.id, file.id, [
          {
            job_id: job.job_id,
            file_id: file.id,
            table_name: file.table_name ?? file.original_name,
          },
        ]);
        close();
        void navigate(detailsPath(file.id));
      }
    } catch (caught) {
      if (!controller.signal.aborted) setError(caught);
    } finally {
      pending.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  const denied = restricted(error);
  if (mode === "delete")
    return (
      <AlertDialog
        open
        onOpenChange={(open) => {
          if (!open && !busy) close();
        }}
      >
        <AlertDialogContent>
          <AlertDialogTitle>{l("delete")}</AlertDialogTitle>
          <AlertDialogDescription>{l("deleteHelp")}</AlertDialogDescription>
          {!denied && (
            <p className="wrap-anywhere font-mono">{file.original_name}</p>
          )}
          {error != null && <Problem error={error} />}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>{l("cancel")}</AlertDialogCancel>
            <Button
              variant="destructive"
              disabled={busy || denied}
              onClick={() => void submit()}
            >
              {l("delete")}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    );
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) close();
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogTitle>{l(mode)}</DialogTitle>
        <DialogDescription>
          {l(mode === "replace" ? "replaceHelp" : "appendHelp")}
        </DialogDescription>
        {!denied && (
          <>
            <p className="wrap-anywhere font-mono">{file.table_name}</p>
            <FilePicker
              format={file.file_type}
              selected={selected}
              busy={busy}
              select={setSelected}
            />
          </>
        )}
        {busy && <TransferProgress progress={progress} />}
        {error != null && <Problem error={error} />}
        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={close}>
            {l("cancel")}
          </Button>
          <Button
            disabled={!selected || busy || denied}
            onClick={() => void submit()}
          >
            {l(mode)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
