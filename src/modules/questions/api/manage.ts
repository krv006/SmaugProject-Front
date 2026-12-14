import {
  createQuestion,
  deleteQuestion,
  updateQuestion,
  type QuestionOut,
  type QuerySpec,
} from "@/shared/api";

export type ManagementAction = "metadata" | "duplicate" | "move" | "delete";
export type ManagementInput = {
  name: string;
  description: string;
  ttl: string;
  destination: string;
};

export function metadataPayload({ name, description, ttl }: ManagementInput) {
  return {
    name,
    description: description || null,
    cache_ttl: ttl ? Number(ttl) : null,
  };
}
export function movementPayload(destination: string) {
  return { collection_id: destination || null };
}
export function duplicationPayload(
  item: QuestionOut,
  input: ManagementInput,
  sourceId: string,
) {
  const definition =
    item.mode === "sql"
      ? { sql: item.sql }
      : { query_spec: item.query_spec as unknown as QuerySpec };
  return {
    name: input.name,
    description: item.description,
    ...movementPayload(input.destination),
    cache_ttl: item.cache_ttl,
    data_source_id: sourceId,
    mode: item.mode,
    ...definition,
    viz_type: item.viz_type,
    viz_settings: item.viz_settings,
  };
}

export async function manageQuestion(
  action: ManagementAction,
  item: QuestionOut,
  input: ManagementInput,
  duplicateSource?: string,
) {
  switch (action) {
    case "delete":
      await deleteQuestion(item.id);
      return;
    case "move":
      return updateQuestion(item.id, movementPayload(input.destination));
    case "metadata":
      return updateQuestion(item.id, metadataPayload(input));
    case "duplicate":
      if (!duplicateSource) throw new Error("Question definition unavailable");
      return createQuestion(duplicationPayload(item, input, duplicateSource));
  }
}
