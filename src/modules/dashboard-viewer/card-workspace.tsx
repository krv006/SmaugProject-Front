import { useRef, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Maximize2, MoreHorizontal } from "lucide-react";
import { Problem } from "@/core/query";
import {
  exportCard,
  HttpError,
  listQuestions,
  type CardOut,
} from "@/shared/api";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/shared/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import type { ActiveFilters } from "@/core/dashboard";
import { exportFilename, exportParams } from "./model";
import { useViewerLabels } from "./labels";

export function CardWorkspace({
  dashboardId,
  userId,
  card,
  filters,
  busy,
  ready,
  canExpand,
  refresh,
  deny,
  content,
}: {
  dashboardId: string;
  userId: string;
  card: CardOut;
  filters: ActiveFilters;
  busy: boolean;
  ready: boolean;
  canExpand: boolean;
  refresh?: () => void;
  deny: (error: HttpError) => void;
  content: (height?: number) => ReactNode;
}) {
  const { v, t, l } = useViewerLabels();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const lock = useRef(false);
  const title = card.question?.name ?? l("unavailable");
  const questions = useQuery({
    queryKey: ["questions", userId],
    queryFn: ({ signal }) => listQuestions(undefined, { signal }),
    enabled: menu && !!card.question_id,
  });
  const questionLink =
    questions.isSuccess &&
    questions.data.some((item) => item.id === card.question_id);

  async function download(format: "csv" | "xlsx") {
    if (!ready || lock.current) return;
    const params = exportParams(card, filters, format);
    lock.current = true;
    setPending(true);
    setError(null);
    try {
      const data = await exportCard(dashboardId, card.id, params);
      const url = URL.createObjectURL(data);
      const link = document.createElement("a");
      link.href = url;
      link.download = exportFilename(title, format);
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (failure) {
      if (
        failure instanceof HttpError &&
        [401, 403, 404].includes(failure.status ?? 0)
      )
        deny(failure);
      else setError(failure);
    } finally {
      lock.current = false;
      setPending(false);
    }
  }
  const actions = (
    <DropdownMenu onOpenChange={setMenu}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={v("actions")}>
          <MoreHorizontal size={16} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {!open && (
          <DropdownMenuItem
            disabled={!canExpand}
            onSelect={() => setOpen(true)}
          >
            {v("expand")}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem disabled={busy || !refresh} onSelect={refresh}>
          {v("refresh")}
        </DropdownMenuItem>
        {questionLink && (
          <DropdownMenuItem asChild>
            <Link to={"/questions/" + card.question_id}>
              {v("openQuestion")}
            </Link>
          </DropdownMenuItem>
        )}
        {(["csv", "xlsx"] as const).map((format) => (
          <DropdownMenuItem
            key={format}
            disabled={!ready || pending}
            onSelect={() => void download(format)}
          >
            {v("export")} · {format.toUpperCase()}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
  const status = (
    <>
      {pending && <p role="status">{t("loading")}</p>}
      {error instanceof Error && <Problem error={error} />}
    </>
  );
  return (
    <>
      <div className="flex items-start justify-between gap-2">
        <h2 className="wrap-anywhere font-semibold">{title}</h2>
        <div className="flex shrink-0 gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label={v("expand")}
            disabled={!canExpand}
            onClick={() => setOpen(true)}
          >
            <Maximize2 size={16} />
          </Button>
          {!open && actions}
        </div>
      </div>
      {!open && (
        <>
          {status}
          {content()}
        </>
      )}
      {open && (
        <Dialog open onOpenChange={(next) => setOpen(next)}>
          <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-auto sm:max-w-[min(90vw,1100px)]">
            <DialogTitle className="wrap-anywhere pr-8">{title}</DialogTitle>
            <DialogDescription>{v("exportLimit")}</DialogDescription>
            <div className="flex flex-wrap justify-end gap-2">
              {actions}
              {(["csv", "xlsx"] as const).map((format) => (
                <Button
                  key={format}
                  variant="outline"
                  disabled={!ready || pending}
                  onClick={() => void download(format)}
                >
                  {v("export")} · {format.toUpperCase()}
                </Button>
              ))}
            </div>
            {status}
            {content(Math.max(240, Math.min(520, window.innerHeight - 250)))}
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
