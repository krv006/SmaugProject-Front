import type {
  CollectionOut,
  DashboardSummary,
  DataSourceOut,
  QueryMode,
  QuestionOut,
  Role,
  UserOut,
} from "@/shared/api";

export function hasRole(user: UserOut, roles: readonly Role[]) {
  return user.is_active && roles.includes(user.role);
}

export function canQuery(
  user: UserOut,
  source: DataSourceOut,
  mode: QueryMode,
) {
  return (
    hasRole(user, ["admin", "analyst"]) &&
    (source.access_level === "sql" ||
      (mode === "builder" && source.access_level === "query_builder"))
  );
}

export function canEdit(
  user: UserOut,
  item: QuestionOut | DashboardSummary | CollectionOut,
) {
  return (
    hasRole(user, ["admin", "analyst"]) &&
    ("can_edit" in item ? item.can_edit : item.level === "edit")
  );
}
