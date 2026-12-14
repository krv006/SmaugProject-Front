import type { ReactNode } from "react";
import { Input } from "@/shared/ui/input";
import { useLabels } from "./labels";

export function QuestionToolbar({
  title,
  onTitle,
  label,
  saved,
  meta,
  children,
  sticky = false,
}: {
  title: string;
  onTitle: (value: string) => void;
  label: string;
  saved: boolean;
  meta?: ReactNode;
  children: ReactNode;
  sticky?: boolean;
}) {
  const { l } = useLabels();
  return (
    <header
      className={
        (sticky ? "sticky top-0 z-20 -mx-1 " : "shrink-0 ") +
        "flex flex-wrap items-center gap-3 border-b bg-background px-2 py-2"
      }
    >
      <div className="min-w-0 flex-1">
        <h1 className="sr-only">{label}</h1>
        <Input
          aria-label={l("title")}
          placeholder={label}
          className="h-9 max-w-lg border-transparent bg-transparent px-2 text-lg font-semibold"
          value={title}
          maxLength={200}
          onChange={(event) => onTitle(event.target.value)}
        />
        <div className="mt-1 flex flex-wrap items-center gap-2 px-2">
          {meta}
          <span className="rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground">
            {l(saved ? "saved" : "draft")}
          </span>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </header>
  );
}
