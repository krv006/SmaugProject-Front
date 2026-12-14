import { useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import type { CollectionOut, UserOut } from "@/shared/api";
import { collectionRights, destinations } from "../lib/access";
import type { CollectionAction } from "./collection-dialog";
import { useCollectionLabels } from "../model/labels";

export type MenuAction = CollectionAction | "permissions";

export function CollectionMenu({
  item,
  items,
  user,
  onAction,
}: {
  item: CollectionOut;
  items: CollectionOut[];
  user: UserOut;
  onAction: (action: MenuAction) => void;
}) {
  const { l, t } = useCollectionLabels();
  const [open, setOpen] = useState(false);
  const rights = collectionRights(user, item);
  if (!rights.writable) return null;
  const child =
    open && destinations(user, items).some((dest) => dest.id === item.id);
  const move =
    open &&
    ((user.role === "admin" && !item.is_personal && !!item.parent_id) ||
      destinations(user, items, item).some(
        (dest) => dest.id !== item.parent_id,
      ));
  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={l("actions")}>
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {child && (
          <DropdownMenuItem onSelect={() => onAction("create")}>
            {t("newCollection")}
          </DropdownMenuItem>
        )}
        {rights.managed && (
          <DropdownMenuItem onSelect={() => onAction("edit")}>
            {l("edit")}
          </DropdownMenuItem>
        )}
        {rights.managed && move && (
          <DropdownMenuItem onSelect={() => onAction("move")}>
            {l("move")}
          </DropdownMenuItem>
        )}
        {rights.permissions && (
          <DropdownMenuItem onSelect={() => onAction("permissions")}>
            {t("permissions")}
          </DropdownMenuItem>
        )}
        {rights.managed && (
          <DropdownMenuItem onSelect={() => onAction("delete")}>
            {l("delete")}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
