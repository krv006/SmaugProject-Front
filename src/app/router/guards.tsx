import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { hasRole, useAuth } from "@/core/auth";
import type { Role } from "@/shared/api";

export function safeReturnTo(value: unknown) {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.includes("\\") ||
    Array.from(value).some((char) => char.charCodeAt(0) < 32)
  )
    return "/";
  try {
    const url = new URL(value, window.location.origin);
    const path = decodeURIComponent(url.pathname);
    if (
      url.origin !== window.location.origin ||
      value.startsWith("//") ||
      path.startsWith("//") ||
      path.includes("\\") ||
      /^\/(login|setup)\/*$/i.test(path)
    )
      return "/";
    return url.pathname + url.search + url.hash;
  } catch {
    return "/";
  }
}

export function SessionGate() {
  const { session, retry } = useAuth();
  const { t } = useTranslation();
  if (session.status === "initializing")
    return <p role="status">{t("initializing")}</p>;
  if (session.status === "initialization-failed") {
    return (
      <main>
        <p role="alert">{t("sessionFailed")}</p>
        <button onClick={() => void retry()}>{t("retry")}</button>
      </main>
    );
  }
  return <Outlet />;
}

export function ProtectedRoute({ roles }: { roles?: readonly Role[] }) {
  const { session } = useAuth();
  const { pathname, search, hash } = useLocation();
  const { t } = useTranslation();
  if (session.status === "setup-required")
    return <Navigate to="/setup" replace />;
  if (session.status === "expired" || session.status === "unauthenticated") {
    return (
      <Navigate
        to="/login"
        replace
        state={{ returnTo: pathname + search + hash }}
      />
    );
  }
  if (session.status !== "authenticated") return null;
  if (roles && !hasRole(session.user, roles))
    return <p role="alert">{t("forbidden")}</p>;
  return <Outlet key={session.user.id} />;
}

export function GuestRoute({ setup = false }: { setup?: boolean }) {
  const { session } = useAuth();
  const { state } = useLocation();
  if (session.status === "authenticated")
    return <Navigate replace to={safeReturnTo(state?.returnTo)} />;
  if (
    session.status === "initializing" ||
    session.status === "initialization-failed"
  )
    return null;
  const needsSetup = session.status === "setup-required";
  if (needsSetup !== setup)
    return (
      <Navigate replace to={needsSetup ? "/setup" : "/login"} state={state} />
    );
  return <Outlet />;
}
