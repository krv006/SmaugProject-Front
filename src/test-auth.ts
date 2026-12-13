import { AxiosError, AxiosHeaders } from "axios";
import { axiosClient } from "@/shared/api";
import { user } from "./test-user";
export { user };

export const signedIn = { user, access_token: "fixture", expires_in: 900 };

type Reply = { status?: number; data?: unknown };
export function fixture(respond: (path: string) => Reply | Promise<Reply>) {
  const previous = axiosClient.defaults.adapter;
  axiosClient.defaults.adapter = async (config) => {
    const { status = 200, data } = await respond(config.url ?? "");
    const response = {
      status,
      data,
      config,
      headers: new AxiosHeaders(),
      statusText: String(status),
    };
    if (status >= 400)
      throw new AxiosError(
        "Request failed",
        undefined,
        config,
        undefined,
        response,
      );
    return response;
  };
  return () => {
    axiosClient.defaults.adapter = previous;
  };
}
