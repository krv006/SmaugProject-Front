import { restore } from "@/core/visualization";
import { canEdit, canQuery } from "@/core/auth";
import {
  HttpError,
  type DataSourceOut,
  type QuestionOut,
  type UserOut,
} from "@/shared/api";

export const variantOf = (item: QuestionOut) => restore(item).settings.variant;

export function filterQuestions(
  items: QuestionOut[],
  filters: URLSearchParams,
  locale: string,
) {
  const search = filters.get("q")?.trim().toLocaleLowerCase(locale);
  const mode = filters.get("mode");
  const collection = filters.get("collection");
  const visualization = filters.get("viz");
  const sort = filters.get("sort");
  return items
    .filter(
      (item) =>
        (!search || item.name.toLocaleLowerCase(locale).includes(search)) &&
        (!mode || item.mode === mode) &&
        (!collection || (item.collection_id ?? "-") === collection) &&
        (!visualization || variantOf(item) === visualization),
    )
    .sort((a, b) =>
      sort === "updated"
        ? Date.parse(b.updated_at) - Date.parse(a.updated_at) ||
          a.name.localeCompare(b.name, locale)
        : a.name.localeCompare(b.name, locale),
    );
}

export function questionAccess(
  user: UserOut,
  item: QuestionOut,
  sources: DataSourceOut[],
) {
  const author = user.role !== "viewer";
  const source = author
    ? sources.find(
        (source) =>
          source.id === item.data_source_id &&
          canQuery(user, source, item.mode),
      )
    : undefined;
  const definition = item.mode === "sql" ? item.sql : item.query_spec;
  const manage = author && canEdit(user, item);
  return {
    source,
    manage,
    edit: !!(manage && source && definition),
    duplicate: !!(source && definition),
  };
}

export const accessLost = (error: unknown) =>
  error instanceof HttpError && [401, 403, 404].includes(error.status ?? 0);
