import { AxiosError, CanceledError, isCancel } from "axios";
import { describe, expect, it } from "vitest";
import { apiBaseUrl } from "@/shared/config/env";
import { HttpError, exportQuestion, health, uploadFile } from "./index";

describe("HttpError", () => {
  it("keeps structured validation paths and skips malformed issues", () => {
    const issue = {
      loc: ["body", "sheets", 1, "columns"],
      msg: "Required",
      type: "missing",
    };
    const details = { errors: [issue, null, { ...issue, loc: [{}] }] };
    const data = {
      error: { code: "VALIDATION_ERROR", message: "Invalid input", details },
    };
    const cause = new Error("transport");
    const error = new HttpError("fallback", 422, data, cause, "trace");
    expect(error).toMatchObject({
      message: data.error.message,
      code: data.error.code,
      status: 422,
      requestId: "trace",
      validationErrors: [issue],
    });
    expect(error.details).toBe(details);
    expect(error.data).toBe(data);
    expect(error.cause).toBe(cause);
  });

  it("uses the transport message for unstructured errors", () => {
    const error = new HttpError("Unavailable", 502, "<html>", undefined);
    expect(error.message).toBe("Unavailable");
    expect(error.validationErrors).toEqual([]);
    expect(error.code).toBeUndefined();
  });
});

describe("generated transport", () => {
  it("normalizes network failure without fabricating a status", async () => {
    const cause = new AxiosError("offline", "ERR_NETWORK");
    await expect(
      health({
        adapter: async () => {
          throw cause;
        },
      }),
    ).rejects.toMatchObject({
      name: "HttpError",
      message: "offline",
      status: undefined,
      cause,
    });
  });

  it("preserves cancellation from TanStack Query signals", async () => {
    const controller = new AbortController();
    controller.abort();
    const error = await health({ signal: controller.signal }).catch(
      (reason: unknown) => reason,
    );
    expect(isCancel(error)).toBe(true);
  });

  it("sends a multipart file with credentials and progress on the configured base", async () => {
    const file = new File([""], "sales.csv");
    const onUploadProgress = () => {};
    const stop = new CanceledError();
    await expect(
      uploadFile(
        { file },
        {
          onUploadProgress,
          adapter: async (config) => {
            expect(config.baseURL).toBe(apiBaseUrl);
            expect(config.url).toBe("/files/upload");
            expect(config.withCredentials).toBe(true);
            expect(config.onUploadProgress).toBe(onUploadProgress);
            expect(config.data).toBeInstanceOf(FormData);
            expect(config.data.get("file")).toBe(file);
            throw stop;
          },
        },
      ),
    ).rejects.toBe(stop);
  });

  it("requests binary exports with encoded path segments", async () => {
    const stop = new CanceledError();
    await expect(
      exportQuestion(
        "a/b",
        { format: "xlsx" },
        {
          adapter: async (config) => {
            expect(config.url).toBe("/questions/a%2Fb/export");
            expect(config.responseType).toBe("blob");
            expect(config.params).toEqual({ format: "xlsx" });
            throw stop;
          },
        },
      ),
    ).rejects.toBe(stop);
  });
});
