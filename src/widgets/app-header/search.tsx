import { useEffect, useState, useRef } from "react";
import { useNavigate, generatePath } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { CircleHelp, Folder, LayoutDashboard, Search } from "lucide-react";
import { search, type CollectionOut } from "@/shared/api";
import { paths, ancestors, restricted } from "@/modules/navigation";
import {
  Command,
  CommandInput,
  CommandList,
  CommandItem,
} from "@/shared/ui/command";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogClose,
} from "@/shared/ui/dialog";
import { Skeleton } from "@/shared/ui/skeleton";

const icons = {
  question: CircleHelp,
  dashboard: LayoutDashboard,
  collection: Folder,
};

export function GlobalSearch({ items }: { items: CollectionOut[] }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(true);
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          ref={trigger}
          aria-keyshortcuts="Control+k Meta+k"
          aria-label={t("search")}
          className="flex h-8 w-60 items-center gap-2 rounded-md border border-input bg-background px-2.5 text-secondary-text hover:bg-elevated"
        >
          <Search size={15} />
          {t("search")}…
          <kbd className="ml-auto rounded-sm border bg-surface px-1 text-[11px]">
            {/Mac/.test(navigator.platform) ? "⌘" : "Ctrl+"}K
          </kbd>
        </button>
      </DialogTrigger>
      <DialogContent
        overlayClassName="bg-foreground/30 dark:bg-background/60"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          (event.target as HTMLElement).querySelector("input")?.focus();
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (trigger.current?.getAttribute("aria-expanded") === "false")
            trigger.current.focus();
        }}
        showCloseButton={false}
        aria-describedby={undefined}
        className="top-24 max-h-[calc(100dvh-120px)] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-[640px]"
      >
        <DialogTitle className="sr-only">{t("search")}</DialogTitle>
        {open && <Results items={items} close={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function Results({
  items,
  close,
}: {
  items: CollectionOut[];
  close: () => void;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [input, setInput] = useState("");
  const [term, setTerm] = useState("");
  const container = useRef<HTMLDivElement>(null);
  // Restore input focus even when a shortcut reopens the exiting Radix portal.
  useEffect(() => {
    const frame = requestAnimationFrame(() =>
      container.current?.querySelector("input")?.focus(),
    );
    return () => cancelAnimationFrame(frame);
  }, []);
  const value = input.trim();
  useEffect(() => {
    const timer = setTimeout(() => setTerm(value), 250);
    return () => clearTimeout(timer);
  }, [value]);
  const ready = !!value && term === value;
  const matches = useQuery({
    queryKey: ["search", ready ? term : ""],
    queryFn: ({ signal }) => search({ q: term }, { signal }),
    enabled: ready,
    staleTime: 0,
    gcTime: 0,
  });
  return (
    <div ref={container}>
      <Command
        label={t("search")}
        shouldFilter={false}
        loop
        className="bg-surface"
      >
        <div className="relative">
          <CommandInput
            value={input}
            onValueChange={setInput}
            maxLength={200}
            aria-label={t("search")}
            placeholder={t("searchHint")}
            className="my-2 min-h-8 px-2 pr-12"
          />
          <DialogClose
            aria-label={t("close")}
            className="absolute top-3 right-3 rounded-sm border bg-elevated px-1.5 py-0.5 text-xs"
          >
            Esc
          </DialogClose>
        </div>
        <CommandList className="max-h-[min(55vh,420px)] p-2">
          {!value ? (
            <p className="p-3 text-muted-foreground">{t("searchHint")}</p>
          ) : !ready || matches.isFetching || matches.isPending ? (
            <div role="status" className="space-y-2 p-2">
              <span className="sr-only">{t("loading")}</span>
              {[1, 2, 3].map((n) => (
                <Skeleton key={n} className="h-10" />
              ))}
            </div>
          ) : matches.isError ? (
            <div role="alert" className="p-3">
              {restricted(matches.error) ? (
                t("forbidden")
              ) : (
                <>
                  {t("loadFailed")}{" "}
                  <button
                    className="text-primary"
                    onClick={() => void matches.refetch()}
                  >
                    {t("retry")}
                  </button>
                </>
              )}
            </div>
          ) : !matches.data.length ? (
            <div role="status" className="p-3">
              {t("noResults")}{" "}
              <button
                className="text-primary"
                onClick={() => {
                  setInput("");
                  container.current?.querySelector("input")?.focus();
                }}
              >
                {t("clear")}
              </button>
            </div>
          ) : (
            <>
              <p
                role="status"
                className="p-2 text-[11px] font-semibold uppercase text-muted-foreground"
              >
                {t("matches")} ({matches.data.length})
              </p>
              {matches.data.map((result) => {
                const Icon = icons[result.type];
                const parent = ancestors(items, result.collection_id)
                  .map((item) =>
                    item.is_personal && !item.parent_id
                      ? t("personal")
                      : item.name,
                  )
                  .join(" / ");
                return (
                  <CommandItem
                    className="gap-3 rounded-md p-3 text-[13px]"
                    key={result.type + result.id}
                    value={result.type + result.id}
                    onSelect={() => {
                      close();
                      navigate(
                        generatePath(paths[result.type], { id: result.id }),
                      );
                    }}
                  >
                    <Icon />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{result.name}</p>
                      {parent && (
                        <p className="truncate text-xs text-secondary-text">
                          {parent}
                        </p>
                      )}
                    </div>
                    <span className="text-xs text-secondary-text">
                      {t(result.type)}
                    </span>
                  </CommandItem>
                );
              })}
            </>
          )}
        </CommandList>
        <div className="border-t bg-background px-4 py-3 text-xs text-secondary-text">
          {t("keys")}
        </div>
      </Command>
    </div>
  );
}
