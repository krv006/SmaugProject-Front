import type { CollectionOut } from "@/shared/api";

export const maxDepth = 10;

export function hierarchy(items: CollectionOut[]) {
  const byId = new Map<string, CollectionOut>();
  for (const item of items) if (!byId.has(item.id)) byId.set(item.id, item);
  function trail(id: string | null) {
    const path: CollectionOut[] = [];
    const seen = new Set<string>();
    while (id && path.length < maxDepth && !seen.has(id)) {
      const item = byId.get(id);
      if (!item) break;
      seen.add(id);
      path.unshift(item);
      id = item.parent_id;
    }
    return { path, complete: id === null };
  }
  const children = new Map<string | null, CollectionOut[]>();
  for (const item of byId.values()) {
    const { path, complete } = trail(item.id);
    const root =
      complete || (path[0].parent_id && !byId.has(path[0].parent_id));
    const parent =
      root && byId.has(item.parent_id ?? "") ? item.parent_id : null;
    const group = children.get(parent) ?? [];
    group.push(item);
    children.set(parent, group);
  }
  return { byId, trail, children };
}

export function collectionPath(
  tree: ReturnType<typeof hierarchy>,
  id: string | null,
  personal: string,
) {
  return tree
    .trail(id)
    .path.map((item) =>
      item.is_personal && !item.parent_id ? personal : item.name,
    )
    .join(" / ");
}
