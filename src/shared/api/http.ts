import {
  isAxiosError,
  isCancel,
  mergeConfig,
  type AxiosRequestConfig,
} from "axios";
import { axiosClient } from "./axios";
import { HttpError } from "./types";

async function errorPayload(data: unknown): Promise<unknown> {
  // Binary downloads can still fail with a JSON error envelope.
  if (data instanceof Blob && data.type.includes("json")) {
    try {
      return JSON.parse(await data.text());
    } catch {
      return data;
    }
  }
  return data;
}

export async function request<T>(
  config: AxiosRequestConfig,
  options?: AxiosRequestConfig,
): Promise<T> {
  try {
    const response = await axiosClient.request<T>(
      mergeConfig(options ?? {}, config),
    );
    return response.status === 204 ? (undefined as T) : response.data;
  } catch (error) {
    if (!isAxiosError<unknown>(error) || isCancel(error)) throw error;

    const requestId = Object.entries(error.response?.headers ?? {}).find(
      ([name]) => name.toLowerCase() === "x-request-id",
    )?.[1];
    const delay = error.response?.headers["retry-after"];
    throw new HttpError(
      error.message,
      error.response?.status,
      await errorPayload(error.response?.data),
      error,
      typeof requestId === "string" ? requestId : undefined,
      typeof delay === "string" &&
        /^\d+$/.test(delay) &&
        Number.isSafeInteger(Number(delay) * 1000)
        ? Number(delay)
        : undefined,
    );
  }
}
