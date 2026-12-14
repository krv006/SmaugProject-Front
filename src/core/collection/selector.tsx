import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Input } from "@/shared/ui/input";
import type { CollectionOut } from "@/shared/api";
import { collectionPath, hierarchy } from "./hierarchy";

export function CollectionSelector({
  items,
  destinations,
  value,
  change,
  emptyLabel,
  searchLabel,
  label,
}: {
  items: CollectionOut[];
  destinations: CollectionOut[];
  value: string;
  change: (id: string) => void;
  emptyLabel?: string;
  searchLabel?: string;
  label?: string;
}) {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const tree = useMemo(() => hierarchy(items), [items]);
  const available = destinations.some((item) => item.id === value);
  return (
    <div className="grid min-w-0 gap-2">
      {searchLabel && (
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label={searchLabel}
          placeholder={searchLabel}
        />
      )}
      <select
        aria-label={label ?? t("collection")}
        className="h-9 w-full min-w-0 rounded-md border bg-surface px-2"
        value={value}
        onChange={(event) => change(event.target.value)}
      >
        {emptyLabel ? (
          <option value="">{emptyLabel}</option>
        ) : (
          !value && (
            <option value="" disabled>
              —
            </option>
          )
        )}
        {value && !available && (
          <option value={value} disabled>
            {collectionPath(tree, value, t("personal")) || "—"}
          </option>
        )}
        {destinations
          .map((item) => ({
            id: item.id,
            label: collectionPath(tree, item.id, t("personal")) || item.name,
          }))
          .filter(
            (item) =>
              item.id === value ||
              item.label
                .toLocaleLowerCase()
                .includes(search.toLocaleLowerCase()),
          )
          .map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
      </select>
    </div>
  );
}
