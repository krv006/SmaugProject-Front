import { Fragment } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  Code,
  Database,
  Folder,
  LayoutDashboard,
  Plus,
  Upload,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/shared/ui/dropdown-menu";
import { paths, type Destination, type Navigation } from "@/modules/navigation";
import type { UserOut } from "@/shared/api";
import { UserMenu } from "./user-menu";
import { GlobalSearch } from "./search";

function CreateMenu({ nav }: { nav: Navigation }) {
  const { t } = useTranslation();
  function action(key: Destination, Icon: LucideIcon, description?: string) {
    if (!nav.allowed[key]) return null;
    return (
      <DropdownMenuItem
        asChild
        className="items-start gap-2.5 rounded-md px-3 py-2 text-[13px]"
      >
        <Link to={paths[key]}>
          <Icon className="mt-0.5" />
          <span className="font-medium">
            {t(key)}
            {description && (
              <span className="mt-0.5 block text-xs font-normal text-secondary-text">
                {description}
              </span>
            )}
          </span>
        </Link>
      </DropdownMenuItem>
    );
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="sm" className="gap-1 text-[13px]">
          <Plus />
          {t("create")}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-[264px] rounded-lg bg-surface p-1.5"
      >
        <DropdownMenuLabel className="text-[11px] uppercase tracking-wide text-muted-foreground">
          {t("queryGroup")}
        </DropdownMenuLabel>
        {action("visual", Workflow, t("visualHint"))}
        {action("sql", Code, t("sqlHint"))}
        {action("upload", Upload, "CSV, TSV, XLSX, XLS")}
        {action("connect", Database, "PostgreSQL, MySQL, MariaDB, MSSQL")}
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-[11px] uppercase tracking-wide text-muted-foreground">
          {t("organize")}
        </DropdownMenuLabel>
        {action("newDashboard", LayoutDashboard)}
        {action("newCollection", Folder)}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function AppHeader({ user, nav }: { user: UserOut; nav: Navigation }) {
  const { t } = useTranslation();
  const { crumbs } = nav;
  return (
    <header className="flex h-(--header-height) shrink-0 items-center justify-between gap-5 border-b bg-surface px-5">
      <nav
        aria-label={t("trail")}
        className="flex min-w-0 items-center gap-1.5"
      >
        {nav.route !== "home" && (
          <Link
            aria-label={t("back")}
            to={crumbs.at(-2)?.to ?? "/"}
            className="grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-elevated"
          >
            <ArrowLeft size={16} />
          </Link>
        )}
        {crumbs.map(({ name, to }, index) => (
          <Fragment key={to + index}>
            {index > 0 && (
              <span className="text-muted-foreground" aria-hidden>
                /
              </span>
            )}
            {index === crumbs.length - 1 ? (
              <span
                title={name}
                aria-current="page"
                className="truncate font-semibold"
              >
                {name}
              </span>
            ) : (
              <Link
                title={name}
                className="truncate text-secondary-text hover:underline"
                to={to}
              >
                {name}
              </Link>
            )}
          </Fragment>
        ))}
      </nav>
      <div className="flex shrink-0 items-center gap-2.5">
        <GlobalSearch items={nav.items} />
        {user.role !== "viewer" && <CreateMenu nav={nav} />}
        <UserMenu user={user} />
      </div>
    </header>
  );
}
