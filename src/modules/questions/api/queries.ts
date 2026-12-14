import { queryOptions, type QueryClient } from "@tanstack/react-query";
import { listQuestions, type QuestionOut } from "@/shared/api";

export const questionListOptions = (userId: string) =>
  queryOptions({
    queryKey: ["questions", userId],
    queryFn: ({ signal }) => listQuestions(undefined, { signal }),
  });

export function refreshQuestionCaches(
  client: QueryClient,
  userId: string,
  question?: QuestionOut,
) {
  if (question)
    client.setQueryData(["question-editor", userId, question.id], question);
  for (const key of [
    "questions",
    "collections",
    "collection",
    "search",
    "navigation",
    "home",
  ]) {
    void client.invalidateQueries({ queryKey: [key] });
  }
}
