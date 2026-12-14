import {
  CodeXml,
  Database,
  DatabaseZap,
  FileUp,
  LayoutDashboard,
  Plus,
  Check,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { paths, type Navigation } from "@/modules/navigation";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/lib/utils";

const icons = {
  visual: Plus,
  sql: CodeXml,
  explorer: Database,
  upload: FileUp,
  connect: DatabaseZap,
  newDashboard: LayoutDashboard,
};
type Action = keyof typeof icons;
const steps: { title: string; actions: Action[] }[] = [
  { title: "connect", actions: ["connect", "upload"] },
  { title: "explore", actions: ["explorer"] },
  { title: "question", actions: ["visual", "sql"] },
  { title: "dashboard", actions: ["newDashboard"] },
];
const hints = {
  visual: "visualHint",
  sql: "sqlHint",
  explorer: "workspace.explorerHint",
  upload: "workspace.uploadHint",
  newDashboard: "workspace.dashboardHint",
};

export function Actions({
  allowed,
  step,
}: {
  allowed: Navigation["allowed"];
  step: number;
}) {
  const { t } = useTranslation();
  function action(key: Action, primary = false, compact = false) {
    if (!allowed[key]) return null;
    const Icon = icons[key];
    const label =
      compact && (key === "connect" || key === "upload")
        ? t("workspace." + key)
        : compact && key === "sql"
          ? "SQL"
          : t(
              !compact && (key === "visual" || key === "sql")
                ? "workspace." + key
                : key,
            );
    if (!allowed.connect && key !== "connect")
      return (
        <Link
          key={key}
          to={paths[key]}
          className="flex min-w-0 items-start gap-3 rounded-lg border bg-surface p-4 hover:border-primary/60 transition-colors"
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-md bg-primary-subtle text-primary">
            <Icon size={16} />
          </span>
          <span className="space-y-1">
            <span className="block font-semibold">{label}</span>
            <span className="block text-xs text-secondary-text">
              {t(hints[key])}
            </span>
          </span>
        </Link>
      );
    return (
      <Button
        asChild
        key={key}
        variant={primary ? "default" : "secondary"}
        className={cn(
          "min-h-9 gap-1.5 text-[12.5px]",
          compact ? "px-2.5" : "px-3",
        )}
      >
        <Link to={paths[key]}>
          {!compact && <Icon />}
          {label}
        </Link>
      </Button>
    );
  }
  if (!step)
    return (
      <nav
        aria-label={t("workspace.actions")}
        className={
          allowed.connect
            ? "flex flex-wrap gap-2"
            : "grid gap-3 sm:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(170px,1fr))]"
        }
      >
        {(Object.keys(icons) as Action[]).map((key) =>
          action(key, key === "visual"),
        )}
      </nav>
    );

  return (
    <section className="space-y-4 rounded-lg border bg-surface p-5">
      <div className="flex flex-wrap justify-between gap-2">
        <h2 className="component-title">{t("workspace.start")}</h2>
        <p className="text-xs text-muted-foreground">{t("workspace.jump")}</p>
      </div>
      <ol className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {steps.map(({ title, actions }, i) => {
          const active = step === i + 1;
          const Icon = icons[actions[0]];
          return (
            <li
              key={title}
              aria-current={active ? "step" : undefined}
              className={cn(
                "flex flex-col justify-between gap-3 rounded-md border p-4",
                active ? "border-primary/30 bg-primary-subtle/60" : "bg-canvas",
              )}
            >
              <div className="space-y-1.5">
                <div
                  className={cn(
                    "flex items-center justify-between font-mono text-[11px] uppercase font-semibold",
                    active ? "text-primary" : "text-muted-foreground",
                  )}
                >
                  <span>
                    {t("workspace.step", { n: i + 1 })}
                    {active && " · " + t("workspace.next")}
                  </span>
                  {(i === 0 && step > 1) || (i === 2 && step === 4) ? (
                    <Check size={16} className="text-success" />
                  ) : (
                    <Icon size={16} />
                  )}
                </div>
                <h3 className="font-semibold">
                  {t("workspace." + title + "Title")}
                </h3>
                <p className="text-balance text-[12.5px] text-secondary-text">
                  {t("workspace." + title + "Text")}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {actions.map((key, j) => action(key, active && j === 0, true))}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
