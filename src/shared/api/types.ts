import type { ErrorDetail } from "./generated/smaug";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// The OpenAPI schema leaves details.errors untyped. Keep nested array indices.
function validationIssues(details: ErrorDetail["details"] | undefined) {
  if (!Array.isArray(details?.errors)) return [];
  return details.errors.flatMap((issue: unknown) => {
    if (!isRecord(issue)) return [];
    const { loc, msg, type } = issue;
    if (
      !Array.isArray(loc) ||
      !loc.every(
        (part: unknown): part is string | number =>
          typeof part === "string" || typeof part === "number",
      ) ||
      typeof msg !== "string" ||
      typeof type !== "string"
    )
      return [];
    return [{ loc, msg, type }];
  });
}

export class HttpError extends Error {
  readonly code?: string;
  readonly details?: ErrorDetail["details"];
  readonly validationErrors: ReturnType<typeof validationIssues>;

  constructor(
    message: string,
    readonly status: number | undefined,
    readonly data: unknown,
    cause: unknown,
    readonly requestId?: string,
 readonly retryAfter?: number,
  ) {
    const backend =
      isRecord(data) && isRecord(data.error) ? data.error : undefined;
    super(
      typeof backend?.message === "string" && backend.message
        ? backend.message
        : message,
      { cause },
    );
    this.name = "HttpError";
    if (typeof backend?.code === "string") this.code = backend.code;
    if (isRecord(backend?.details)) this.details = backend.details;
    this.validationErrors = validationIssues(this.details);
  }
}
