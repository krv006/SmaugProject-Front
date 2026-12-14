import { updateMe, type Locale } from "@/shared/api";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { skipToken, useQuery, useQueryClient } from "@tanstack/react-query";
import { createSession, sessionKey, type Session } from "./session";

const AuthContext = createContext<ReturnType<typeof createSession> | null>(
  null,
);

export function AuthProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const [auth] = useState(() => createSession(client));
  useEffect(() => {
    const uninstall = auth.install();
    void auth.initialize();
    return uninstall;
  }, [auth]);
  return <AuthContext.Provider value={auth}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const client = useQueryClient();
  const auth = useContext(AuthContext);
  const { data: session = { status: "initializing" } } = useQuery<Session>({
    queryKey: sessionKey,
    queryFn: skipToken,
  });
  if (!auth) throw new Error("AuthProvider is required");
  return {
    session,
    login: auth.login,
    setup: auth.setup,
    logout: auth.logout,
    async setLocale(locale: Locale) {
      const updated = await updateMe({ locale });
      client.setQueryData<Session>(sessionKey, (previous) =>
        previous?.status === "authenticated" && previous.user.id === updated.id
          ? { ...previous, user: { ...previous.user, locale: updated.locale } }
          : previous,
      );
    },
    retry: auth.initialize,
  };
}
