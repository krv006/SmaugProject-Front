import { useQuery } from "@tanstack/react-query";
import { readSchema, type DataSourceOut, type UserOut } from "@/shared/api";

export function schemaScope(source: string, user: string) {
  return ["source", source, "explorer", user];
}
export function useSchema(
  source: DataSourceOut | undefined,
  user: UserOut,
  enabled = true,
) {
  return useQuery({
    queryKey: [...schemaScope(source?.id ?? "", user.id), "schema"],
    enabled: !!source && enabled,
    queryFn: ({ signal }) => readSchema(source!.id, { signal }),
  });
}
