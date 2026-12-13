import { QueryClient } from "@tanstack/react-query";
import { AxiosError, isCancel } from "axios";
import { beforeEach, expect, test, vi } from "vitest";
import { listQuestions, me, runQuery } from "@/shared/api";
import { fixture, signedIn, user } from "@/test-auth";
import { createSession, sessionKey, type Session } from "./session";

const credentials = { email: user.email, password: "test-password" };
const unauthorized = { status: 401 };
let client: QueryClient;
let auth: ReturnType<typeof createSession>;
const session = () => client.getQueryData<Session>(sessionKey);
const calls: string[] = [];
const responders = new Map<
  string,
  () =>
    | Promise<{ status?: number; data?: unknown }>
    | { status?: number; data?: unknown }
>();
const count = (path: string) => calls.filter((call) => call === path).length;

beforeEach(() => {
  client = new QueryClient();
  auth = createSession(client);
  calls.length = 0;
  responders.clear();
  responders.set("/setup/status", () => ({ data: { needs_setup: false } }));
  responders.set("/me", () => ({ data: user }));
  responders.set("/auth/refresh", () => ({ data: signedIn }));
  const restore = fixture((path) => {
    calls.push(path);
    const respond = responders.get(path);
    if (!respond) throw new Error("Unexpected request: " + path);
    return respond();
  });
  const uninstall = auth.install();
  return () => {
    uninstall();
    restore();
    client.clear();
  };
});

test("restores via cookies once even when mounted twice", async () => {
  responders.set("/me", () =>
    count("/me") === 1 ? unauthorized : { data: user },
  );
  await Promise.all([auth.initialize(), auth.initialize()]);
  expect(calls).toEqual(["/setup/status", "/me", "/auth/refresh", "/me"]);
  expect(session()).toEqual({ status: "authenticated", user });
});

test("setup creates an authenticated administrator without a login", async () => {
  responders.set("/setup/status", () => ({ data: { needs_setup: true } }));
  responders.set("/setup", () => ({
    data: { ...signedIn, user: { ...user, role: "admin" } },
  }));
  await auth.initialize();
  expect(session()?.status).toBe("setup-required");
  await auth.setup({
    ...credentials,
    full_name: user.full_name,
    organization_name: "Test",
  });
  expect(session()).toMatchObject({
    status: "authenticated",
    user: { role: "admin" },
  });
  expect(calls).toEqual(["/setup/status", "/setup"]);
});

test("invalid credentials stay guest and successful login caches only the user", async () => {
  responders.set("/me", () => unauthorized);
  responders.set("/auth/refresh", () => unauthorized);
  await auth.initialize();
  expect(session()?.status).toBe("unauthenticated");
  responders.set("/auth/login", () => unauthorized);
  await expect(auth.login(credentials)).rejects.toMatchObject({ status: 401 });
  expect(count("/auth/refresh")).toBe(1);
  expect(session()?.status).toBe("unauthenticated");
  responders.set("/auth/login", () => ({ data: signedIn }));
  await auth.login(credentials);
  expect(session()).toEqual({ status: "authenticated", user });
  expect(localStorage.length).toBe(0);
  expect(sessionStorage.length).toBe(0);
});

test("a successful HTML fallback never grants access", async () => {
  responders.set("/me", () => ({ data: "<html></html>" }));
  await auth.initialize();
  expect(session()?.status).toBe("initialization-failed");
});

test("concurrent 401s share one refresh and replay each read once", async () => {
  await auth.initialize();
  let release!: () => void;
  const wait = new Promise<void>((resolve) => {
    release = resolve;
  });
  responders.set("/auth/refresh", async () => {
    await wait;
    return { data: signedIn };
  });
  responders.set("/questions", () =>
    count("/questions") <= 2 ? unauthorized : { data: [] },
  );
  const reads = Promise.all([listQuestions(), listQuestions()]);
  await vi.waitFor(() => expect(count("/auth/refresh")).toBe(1));
  release();
  await expect(reads).resolves.toEqual([[], []]);
  expect(count("/questions")).toBe(4);
  expect(count("/auth/refresh")).toBe(1);
});

test("persistent 401 stops after one replay and expires the session", async () => {
  await auth.initialize();
  responders.set("/questions", () => unauthorized);
  await expect(listQuestions()).rejects.toMatchObject({ status: 401 });
  expect(count("/questions")).toBe(2);
  expect(count("/auth/refresh")).toBe(1);
  expect(session()?.status).toBe("expired");
});

test("refresh rejection clears private data and cannot recurse", async () => {
  await auth.initialize();
  client.setQueryData(["private"], 1);
  responders.set("/auth/refresh", () => unauthorized);
  responders.set("/questions", () => unauthorized);
  await Promise.allSettled([listQuestions(), listQuestions()]);
  expect(count("/auth/refresh")).toBe(1);
  expect(session()?.status).toBe("expired");
  expect(client.getQueryData(["private"])).toBeUndefined();
});

test("a network outage during refresh clears identity without entering login", async () => {
  await auth.initialize();
  responders.set("/questions", () => unauthorized);
  responders.set("/auth/refresh", () => {
    throw new AxiosError("offline");
  });
  await expect(listQuestions()).rejects.toThrow("offline");
  expect(session()?.status).toBe("initialization-failed");
});

test("does not replay analytical executions", async () => {
  await auth.initialize();
  responders.set("/query/run", () => unauthorized);
  await expect(
    runQuery({ mode: "sql", data_source_id: "source", sql: "SELECT 1" }),
  ).rejects.toMatchObject({ status: 401 });
  expect(count("/query/run")).toBe(1);
});

test("logout drops cache and rejects an old in-flight response", async () => {
  await auth.initialize();
  client.setQueryData(["private"], 1);
  let finish!: () => void;
  const wait = new Promise<void>((resolve) => {
    finish = resolve;
  });
  responders.set("/me", async () => {
    await wait;
    return { data: user };
  });
  const pending = me().catch((error: unknown) => error);
  responders.set("/auth/logout", () => ({ status: 204 }));
  await auth.logout();
  finish();
  expect(isCancel(await pending)).toBe(true);
  expect(client.getQueryData(["private"])).toBeUndefined();
  expect(session()?.status).toBe("unauthenticated");
});

test("a changed identity invalidates old reads and cached data", async () => {
  await auth.initialize();
  client.setQueryData(["private"], 1);
  responders.set("/questions", () => unauthorized);
  responders.set("/auth/refresh", () => ({
    data: { ...signedIn, user: { ...user, id: "other" } },
  }));
  await expect(listQuestions()).rejects.toMatchObject({ status: 401 });
  expect(count("/questions")).toBe(1);
  expect(session()).toMatchObject({ user: { id: "other" } });
  expect(client.getQueryData(["private"])).toBeUndefined();
});

test("logout is never refreshed or repeated", async () => {
  await auth.initialize();
  responders.set("/auth/logout", () => unauthorized);
  await expect(auth.logout()).rejects.toMatchObject({ status: 401 });
  expect(count("/auth/refresh")).toBe(0);
  expect(session()?.status).toBe("unauthenticated");
});

test("logout invalidates a pending refresh before it can replay a read", async () => {
  await auth.initialize();
  let release!: () => void;
  const wait = new Promise<void>((resolve) => {
    release = resolve;
  });
  responders.set("/auth/refresh", async () => {
    await wait;
    return { data: signedIn };
  });
  responders.set("/questions", () => unauthorized);
  responders.set("/auth/logout", () => ({ status: 204 }));
  const read = expect(listQuestions()).rejects.toMatchObject({ status: 401 });
  await vi.waitFor(() => expect(count("/auth/refresh")).toBe(1));
  const logout = auth.logout();
  expect(session()?.status).toBe("initializing");
  release();
  await Promise.all([logout, read]);
  expect(count("/questions")).toBe(1);
  expect(session()?.status).toBe("unauthenticated");
});

test("late 401 from the previous credential version reuses the completed refresh", async () => {
  await auth.initialize();
  let release!: () => void;
  const wait = new Promise<void>((resolve) => {
    release = resolve;
  });
  responders.set("/questions", async () => {
    if (count("/questions") === 1) {
      await wait;
      return unauthorized;
    }
    return { data: [] };
  });
  const delayed = listQuestions();
  responders.set("/me", () =>
    count("/me") === 2 ? unauthorized : { data: user },
  );
  await me();
  release();
  await expect(delayed).resolves.toEqual([]);
  expect(count("/auth/refresh")).toBe(1);
});
