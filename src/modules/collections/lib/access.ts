import { canEdit } from "@/core/auth";
import { hierarchy, maxDepth } from "@/core/collection";
import type { CollectionOut, UserOut } from "@/shared/api";

export function collectionRights(user: UserOut, item: CollectionOut) {
  const writable = canEdit(user, item);
  const managed = writable && !(item.is_personal && !item.parent_id);
  return {
    writable,
    managed,
    permissions: writable && user.role === "admin" && !item.is_personal,
  };
}

export function destinations(
  user: UserOut,
  items: CollectionOut[],
  moving?: CollectionOut,
) {
  const tree = hierarchy(items);
  const subtreeHeight = moving
    ? Math.max(
        1,
        ...items.map((item) => {
          const path = tree.trail(item.id).path;
          const index = path.findIndex((node) => node.id === moving.id);
          return index < 0 ? 0 : path.length - index;
        }),
      )
    : 1;
  return [...tree.byId.values()].filter((item) => {
    const { path, complete } = tree.trail(item.id);
    return (
      canEdit(user, item) &&
      (complete || !moving) &&
      path.length + subtreeHeight <= maxDepth &&
      (!moving ||
        (moving.is_personal === item.is_personal &&
          !path.some((node) => node.id === moving.id)))
    );
  });
}
