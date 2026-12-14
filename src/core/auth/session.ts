import type { QueryClient } from "@tanstack/react-query";
import {
  CanceledError,
  isAxiosError,
  type InternalAxiosRequestConfig,
} from "axios";
import {
  axiosClient,
  HttpError,
  login,
  logout,
  me,
  refresh,
  Role,
  setup,
  setupStatus,
  type LoginRequest,
  type SetupRequest,
  type UserOut,
} from "@/shared/api";

export type Session =
  | {
      status: "initializing";
      restoring?: boolean;
    }
  | { status: "setup-required" | "expired" }
  | { status: "unauthenticated"; configured?: boolean }
  | { status: "initialization-failed"; error: unknown }
  | { status: "authenticated"; user: UserOut };

export const sessionKey = ["auth", "session"] as const;

type RequestConfig = InternalAxiosRequestConfig & {
  sessionEpoch?: number;
  credentialVersion?: number;
  replayed?: boolean;
};

const publicPaths = new Set([
  "/setup/status",
  "/setup",
  "/auth/login",
  "/auth/logout",
  "/auth/refresh",
  "/health",
]);

// A misconfigured SPA fallback can return HTML with a successful HTTP status.
function verifiedUser(user: UserOut) {
  if (
    typeof user?.id !== "string" ||
    !user.id ||
    user.is_active !== true ||
    !Object.values(Role).includes(user.role)
  ) {
    throw new Error("Invalid session response");
  }
  return user;
}

function canReplay(config: RequestConfig) {
  const path = config.url?.split("?")[0] ?? "";
  return (
    config.method === "get" && !/\/(export|preview|inspect)\/?$/.test(path)
  );
}

export function createSession(client: QueryClient) {
  // Epoch isolates identities. Version also covers late 401s from before a refresh.
  let epoch = 0;
  let version = 0;
  let refreshing: Promise<void> | undefined;
  let changing = false;
  let initializing: Promise<void> | undefined;
  const current = () => client.getQueryData<Session>(sessionKey);
  const publish = (session: Session) =>
    client.setQueryData<Session>(sessionKey, session);

  function reset(session: Session) {
    epoch++;
    publish(session);
    const sessionQuery = client
      .getQueryCache()
      .find({ queryKey: sessionKey, exact: true });
    client.removeQueries({ predicate: (query) => query !== sessionQuery });
    client.getMutationCache().clear();
  }

  function fail(error: unknown) {
    if (error instanceof HttpError && error.status === 401) {
      reset({
        status:
          current()?.status === "authenticated" ? "expired" : "unauthenticated",
      });
    } else {
      reset({ status: "initialization-failed", error });
    }
  }

  async function renew(start: number) {
    try {
      const user = verifiedUser((await refresh()).user);
      if (epoch !== start) return;
      version++;
      const previous = current();
      if (previous?.status === "authenticated") {
        if (previous.user.id !== user.id || previous.user.role !== user.role) {
          reset({ status: "authenticated", user });
        } else {
          publish({ status: "authenticated", user });
        }
      }
    } catch (error) {
      if (epoch === start) fail(error);
      throw error;
    } finally {
      refreshing = undefined;
    }
  }

  function install() {
    const before = axiosClient.interceptors.request.use(
      (config: RequestConfig) => {
        if (!publicPaths.has(config.url?.split("?")[0] ?? "")) {
          config.sessionEpoch = epoch;
          config.credentialVersion = version;
        }
        return config;
      },
      undefined,
      { synchronous: true },
    );

    const after = axiosClient.interceptors.response.use(
      (response) => {
        const config: RequestConfig = response.config;
        if (
          config.sessionEpoch !== undefined &&
          config.sessionEpoch !== epoch
        ) {
          throw new CanceledError("Session changed");
        }
        return response;
      },
      async (error: unknown) => {
        if (!isAxiosError(error) || !error.config) throw error;
        const config: RequestConfig = error.config;
        if (
          config.sessionEpoch === undefined ||
          error.response?.status !== 401 ||
          config.sessionEpoch !== epoch ||
          changing ||
          config.signal?.aborted
        )
          throw error;
        const status = current()?.status;
        if (status !== "authenticated" && status !== "initializing")
          throw error;
        if (config.replayed) {
          if (config.credentialVersion === version) {
            reset({
              status:
                status === "authenticated" ? "expired" : "unauthenticated",
            });
          }
          throw error;
        }
        if (config.credentialVersion === version) {
          refreshing ??= renew(epoch);
          await refreshing;
        }
        if (config.sessionEpoch !== epoch || changing || !canReplay(config))
          throw error;
        config.replayed = true;
        return axiosClient.request(config);
      },
    );
    return () => {
      axiosClient.interceptors.request.eject(before);
      axiosClient.interceptors.response.eject(after);
    };
  }

  async function restore() {
    const start = epoch;
    publish({ status: "initializing" });
    try {
      const status = await setupStatus();
      if (start !== epoch) return;
      if (typeof status?.needs_setup !== "boolean")
        throw new Error("Invalid setup status");
      if (status.needs_setup) {
        reset({ status: "setup-required" });
        return;
      }
      publish({ status: "initializing", restoring: true });
      const user = verifiedUser(await me());
      if (start === epoch) reset({ status: "authenticated", user });
    } catch (error) {
      if (start === epoch) fail(error);
    }
  }

  function initialize() {
    if (changing) return Promise.resolve();
    initializing ??= restore().finally(() => {
      initializing = undefined;
    });
    return initializing;
  }

  async function change(
    action: () => Promise<UserOut | undefined>,
    signingOut = false,
  ) {
    if (changing || initializing)
      throw new CanceledError("Session change in progress");
    changing = true;
    try {
      // Hide private content immediately. Let an earlier Set-Cookie finish
      // before logout clears cookies, without accepting its user or replaying reads.
      if (signingOut) reset({ status: "initializing" });
      await refreshing?.catch(() => undefined);
      const user = await action();
      reset(
        user
          ? { status: "authenticated", user }
          : { status: "unauthenticated" },
      );
    } finally {
      changing = false;
    }
  }

  return {
    install,
    initialize,
    login: (body: LoginRequest) =>
      change(async () => verifiedUser((await login(body)).user)),
    setup: async (body: SetupRequest) => {
      try {
        await change(async () => verifiedUser((await setup(body)).user));
      } catch (error) {
        if (error instanceof HttpError && error.status === 403) {
          await initialize();
          if (current()?.status === "unauthenticated")
            publish({ status: "unauthenticated", configured: true });
        }
        throw error;
      }
    },
    logout: () =>
      change(async () => {
        try {
          await logout();
        } catch (error) {
          fail(error);
          throw error;
        }
        return undefined;
      }, true),
  };
}
