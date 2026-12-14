import { canEdit } from "@/core/auth";
import { maxDepth } from "@/core/collection";
import { useState, type ReactElement } from "react";
import { Link, NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ChartLine,
  ChevronRight,
  CircleHelp,
  Database,
  File,
  Folder,
  FolderOpen,
  House,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Shield,
  User,
  type LucideIcon,
} from "lucide-react";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/shared/ui/tooltip";
import { cn } from "@/shared/lib/utils";
import {
  paths,
  restricted,
  type Navigation,
  type Destination,
} from "@/modules/navigation";
import type { CollectionOut } from "@/shared/api";

const row =
  "flex min-w-0 items-center rounded-md text-secondary-text hover:bg-elevated hover:text-foreground aria-[current=page]:bg-primary-subtle aria-[current=page]:text-primary";
const caption =
  "text-[11px] font-semibold uppercase tracking-[0.04em] text-muted-foreground";

function Hint({ label, children }: { label: string; children: ReactElement }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent
        side="right"
        sideOffset={8}
        className="max-w-xs wrap-anywhere"
      >
        {label}
      </TooltipContent>
    </Tooltip>
  );
}

type Branches = Map<string | null, CollectionOut[]>;
function TreeNode({
  item,
  nav,
  branches,
  depth = 0,
}: {
  item: CollectionOut;
  nav: Navigation;
  branches: Branches;
  depth?: number;
}) {
  const { t } = useTranslation();
  const personal = item.is_personal && !item.parent_id;
  const label = personal ? t("personal") : item.name;
  const children = branches.get(item.id) ?? [];
  const active = nav.chain.some((node) => node.id === item.id);
  const [override, setOverride] = useState<{ path: string; open: boolean }>();
  const path = nav.chain.at(-1)?.id ?? "";
  const open = override?.path === path ? override.open : active;
  return (
    <li>
      <div className="flex items-center">
        {children.length > 0 && (
          <button
            className="grid size-6 shrink-0 place-items-center rounded-sm hover:bg-elevated"
            aria-expanded={open}
            aria-label={label}
            onClick={() => setOverride({ path, open: !open })}
          >
            <ChevronRight className={cn("size-3.5", open && "rotate-90")} />
          </button>
        )}
        <Hint label={label}>
          <NavLink
            to={"/collections/" + item.id}
            title={label}
            className={cn(
              row,
              "h-7 flex-1 gap-2 px-2",
              personal && "font-medium",
            )}
          >
            {personal && <User className="size-4 shrink-0" />}
            <span className="truncate">{label}</span>
          </NavLink>
        </Hint>
        {canEdit(nav.user, item) &&
          nav.hierarchy.trail(item.id).path.length < maxDepth && (
            <Hint label={t("newCollection")}>
              <Link
                className="grid size-6 shrink-0 place-items-center rounded-sm text-muted-foreground hover:bg-elevated"
                to={
                  paths.newCollection +
                  "?" +
                  new URLSearchParams({ parent: item.id }).toString()
                }
                aria-label={t("newCollection") + " · " + label}
              >
                <Plus className="size-3.5" />
              </Link>
            </Hint>
          )}
      </div>
      {open && depth < 9 && children.length > 0 && (
        <ul className={depth < 4 ? "ml-3.5 border-l pl-1" : ""}>
          {children.map((child) => (
            <TreeNode
              key={child.id}
              item={child}
              branches={branches}
              nav={nav}
              depth={depth + 1}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

function Tree({ nav }: { nav: Navigation }) {
  const { t } = useTranslation();
  const [sharedOverride, setSharedOverride] = useState<{
    path: string;
    open: boolean;
  }>();
  const path = nav.chain.at(-1)?.id ?? "";
  const open = sharedOverride?.path === path ? sharedOverride.open : true;
  const { collections, items } = nav;
  if (collections.isPending)
    return (
      <p role="status" className="p-2">
        {t("loading")}
      </p>
    );
  if (collections.isError)
    return (
      <div className="p-2" role="alert">
        {restricted(collections.error) ? (
          t("forbidden")
        ) : (
          <>
            {t("loadFailed")}{" "}
            <button
              className="text-primary"
              onClick={() => void collections.refetch()}
            >
              {t("retry")}
            </button>
          </>
        )}
      </div>
    );
  if (!items.length)
    return <p className="p-2 text-muted-foreground">{t("empty")}</p>;
  const branches = nav.hierarchy.children;
  const roots = branches.get(null) ?? [];
  const shared = roots.filter((item) => !item.is_personal);
  return (
    <ul className="max-h-[45vh] overflow-y-auto overflow-x-hidden px-1 py-1">
      {roots
        .filter((item) => item.is_personal)
        .map((item) => (
          <TreeNode key={item.id} item={item} branches={branches} nav={nav} />
        ))}
      {shared.length > 0 && (
        <li>
          <button
            aria-expanded={open}
            className={cn(row, "h-7 w-full gap-1.5 px-2 font-medium")}
            onClick={() => setSharedOverride({ path, open: !open })}
          >
            <ChevronRight className={cn("size-3.5", open && "rotate-90")} />
            <FolderOpen className="size-4 text-primary" />
            {t("shared")}
          </button>
          {open && (
            <ul className="ml-3.5 space-y-0.5 border-l pl-2.5">
              {shared.map((item) => (
                <TreeNode
                  key={item.id}
                  item={item}
                  branches={branches}
                  nav={nav}
                />
              ))}
            </ul>
          )}
        </li>
      )}
    </ul>
  );
}

export function AppSidebar({
  nav,
  collapsed,
  toggle,
}: {
  nav: Navigation;
  collapsed: boolean;
  toggle: () => void;
}) {
  const { t } = useTranslation();
  function link(key: Destination, Icon: LucideIcon) {
    if (!nav.allowed[key]) return null;
    const label = t(key);
    const element = (
      <NavLink
        to={paths[key]}
        aria-label={label}
        className={cn(
          row,
          "h-8 gap-2.5 px-2.5 font-medium",
          collapsed && "justify-center",
          key === "administration" && "bg-elevated",
        )}
      >
        <Icon strokeWidth={1.75} className="size-4 shrink-0" />
        {!collapsed && (
          <>
            <span className="truncate">{label}</span>
            {key === "administration" && (
              <span className="ml-auto shrink-0 text-[11px] text-muted-foreground">
                {t("adminShort")}
              </span>
            )}
          </>
        )}
      </NavLink>
    );
    return collapsed ? <Hint label={label}>{element}</Hint> : element;
  }
  const toggleLabel = t(collapsed ? "expand" : "collapse");
  const control = (
    <Hint label={toggleLabel}>
      <button
        aria-label={toggleLabel}
        aria-expanded={!collapsed}
        className="mx-auto grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-elevated"
        onClick={toggle}
      >
        {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
      </button>
    </Hint>
  );
  return (
    <aside
      className={cn(
        "flex shrink-0 flex-col border-r bg-surface",
        collapsed ? "w-(--sidebar-collapsed)" : "w-(--sidebar-width)",
      )}
    >
      <div className="flex h-(--header-height) shrink-0 items-center border-b px-3.5">
        <Link
          className="flex items-center gap-2 rounded-md"
          aria-label="Smaug"
          to="/"
        >
          <span className="grid size-6 place-items-center rounded-md bg-primary text-primary-foreground">
            <ChartLine size={14} strokeWidth={2.25} />
          </span>
          {!collapsed && (
            <span className="component-title tracking-tight">Smaug</span>
          )}
        </Link>
        {!collapsed && <div className="ml-auto">{control}</div>}
      </div>
      <nav
        aria-label={t("navigation")}
        className="min-h-0 flex-1 space-y-4 overflow-y-auto px-2 py-2.5"
      >
        {collapsed && control}
        <div className="space-y-0.5">
          {link("home", House)}
          {link("questions", CircleHelp)}
          {link("dashboards", LayoutDashboard)}
        </div>
        {collapsed ? (
          <Hint label={t("collections")}>
            <button
              aria-label={t("collections")}
              onClick={toggle}
              className={cn(
                row,
                "h-8 w-full justify-center",
                nav.chain.length && "bg-primary-subtle text-primary",
              )}
            >
              <Folder size={16} />
            </button>
          </Hint>
        ) : (
          <section>
            <div className="flex items-center justify-between px-2.5 pb-1">
              <Link className={caption} to={paths.collections}>
                {t("collections")}
              </Link>
              {nav.allowed.newCollection && (
                <Link
                  to={paths.newCollection}
                  aria-label={t("newCollection")}
                  className="grid size-5 place-items-center rounded-sm hover:bg-elevated"
                >
                  <Plus size={14} />
                </Link>
              )}
            </div>
            <Tree key={nav.chain.at(-1)?.id} nav={nav} />
          </section>
        )}
        {nav.allowed.explorer && (
          <div className="space-y-0.5">
            {!collapsed && (
              <h2 className={cn(caption, "px-2.5 pb-1.5")}>{t("data")}</h2>
            )}
            {link("explorer", Database)}
            {link("files", File)}
          </div>
        )}
      </nav>
      {nav.allowed.administration && (
        <footer className="shrink-0 border-t p-2">
          {link("administration", Shield)}
        </footer>
      )}
    </aside>
  );
}
