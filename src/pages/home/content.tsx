import {
  ArrowRight,
  Folder,
  LayoutDashboard,
  CircleHelp,
  LockKeyhole,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, generatePath } from "react-router-dom";
import { paths } from "@/modules/navigation";
import type {
  DashboardSummary,
  QuestionOut,
  CollectionOut,
  Role,
} from "@/shared/api";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
  TableCell,
} from "@/shared/ui/table";
import { cn } from "@/shared/lib/utils";

const card =
  "min-w-0 rounded-lg border bg-surface transition-colors hover:border-primary/60";
export function Dashboards({
  rows,
  role,
  names,
}: {
  rows: DashboardSummary[];
  role: Role;
  names: Map<string, string>;
}) {
  const { t } = useTranslation();
  if (!rows.length)
    return <Empty icon="dashboard" label={t("workspace.noDashboards")} />;
  return (
    <div
      className={cn(
        "grid gap-4 sm:grid-cols-2",
        role === "admin" && "lg:grid-cols-3",
      )}
    >
      {rows.slice(0, role === "admin" ? 3 : 2).map((row) => {
        const location = names.get(row.collection_id);
        return (
          <Link
            key={row.id}
            to={generatePath(paths.dashboard, { id: row.id })}
            className={cn(card, "flex flex-col gap-2 p-4")}
          >
            <div
              className={cn(
                "flex items-center gap-2 text-xs text-muted-foreground",
                role === "viewer" && "order-1",
                role === "analyst" && "order-2 mt-auto",
              )}
            >
              <LayoutDashboard className="shrink-0 text-primary" size={16} />
              <span className="truncate" title={location}>
                {location}
              </span>
            </div>
            <h3 className="component-title truncate" title={row.name}>
              {row.name}
            </h3>
            {row.description && (
              <p
                className={cn(
                  "line-clamp-2 wrap-anywhere text-secondary-text",
                  role === "viewer" && "order-2",
                )}
                title={row.description}
              >
                {row.description}
              </p>
            )}
            {role === "viewer" && (
              <span className="order-3 mt-auto flex items-center gap-1 pt-1 text-xs text-primary">
                {t("workspace.open")}
                <ArrowRight size={14} />
              </span>
            )}
          </Link>
        );
      })}
    </div>
  );
}

export function Questions({
  rows,
  analyst,
  names,
}: {
  rows: QuestionOut[];
  analyst: boolean;
  names: Map<string, string>;
}) {
  const { t } = useTranslation();
  if (!rows.length)
    return <Empty icon="question" label={t("workspace.noQuestions")} />;
  return (
    <Table
      density="standard"
      className="table-fixed min-w-[560px]"
      aria-label={t("workspace.saved")}
    >
      <TableHeader className="bg-canvas">
        <TableRow>
          <TableHead className="px-4">{t("workspace.name")}</TableHead>
          {analyst && (
            <TableHead className="w-28">{t("workspace.mode")}</TableHead>
          )}
          <TableHead className="w-[130px]">{t("workspace.display")}</TableHead>
          <TableHead className="w-[28%]">{t("collection")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.slice(0, analyst ? 3 : 4).map((row) => {
          const location = row.collection_id
            ? names.get(row.collection_id)
            : null;
          return (
            <TableRow
              key={row.id}
              className="relative hover:bg-canvas focus-within:bg-primary-subtle"
            >
              <TableCell className="px-4">
                <Link
                  title={row.name}
                  className="block truncate font-medium after:absolute after:inset-0 hover:text-primary focus-visible:-outline-offset-2"
                  to={generatePath(paths.question, { id: row.id })}
                >
                  {row.name}
                </Link>
              </TableCell>
              {analyst && (
                <TableCell>
                  {row.mode === "sql" ? "SQL" : t("workspace.builder")}
                </TableCell>
              )}
              <TableCell className="text-secondary-text">
                {row.viz_type === "kpi"
                  ? "KPI"
                  : t("workspace." + row.viz_type)}
              </TableCell>
              <TableCell
                className="truncate text-secondary-text"
                title={location ?? undefined}
              >
                {location ?? "—"}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

export function Collections({
  rows,
  role,
}: {
  rows: CollectionOut[];
  role: Role;
}) {
  const { t } = useTranslation();
  if (!rows.length) return <Empty label={t("empty")} icon="collection" />;
  return (
    <div
      className={cn(
        "grid gap-3 sm:grid-cols-2",
        role === "admin" ? "lg:grid-cols-4" : "lg:grid-cols-3",
      )}
    >
      {rows.slice(0, role === "admin" ? 4 : 3).map((item) => {
        const name =
          item.is_personal && !item.parent_id ? t("personal") : item.name;
        const Icon = item.is_personal ? LockKeyhole : Folder;
        return (
          <Link
            key={item.id}
            to={generatePath(paths.collection, { id: item.id })}
            title={name}
            className={cn(card, "flex items-center gap-2.5 px-3.5 py-2.5")}
          >
            <Icon size={16} className="shrink-0 text-secondary-text" />
            <div className="min-w-0">
              <p className="truncate font-medium">{name}</p>
              {role === "viewer" && (
                <p className="text-xs text-muted-foreground">
                  {t("workspace.access")}
                </p>
              )}
            </div>
          </Link>
        );
      })}
    </div>
  );
}

function Empty({
  icon,
  label,
}: {
  icon: "dashboard" | "question" | "collection";
  label: string;
}) {
  const Icon = {
    dashboard: LayoutDashboard,
    question: CircleHelp,
    collection: Folder,
  }[icon];
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-2 bg-surface p-6 text-secondary-text",
        icon !== "question" && "rounded-lg border",
      )}
    >
      <Icon size={20} className="text-muted-foreground" />
      <p>{label}</p>
    </div>
  );
}
