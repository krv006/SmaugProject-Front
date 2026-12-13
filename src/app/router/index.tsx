import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import { HomePage } from "@/pages/home";
import { NotFoundPage } from "@/pages/not-found";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/core/auth";
import { GuestRoute, ProtectedRoute, SessionGate } from "./guards";

const Showcase = import.meta.env.DEV
  ? lazy(() => import("@/pages/design-system"))
  : null;

function AuthPlaceholder() {
  const { session } = useAuth();
  const { t } = useTranslation();
  return (
    <main>
      {session.status === "expired" && <p role="alert">{t("expired")}</p>}
      <h1>{t(session.status === "setup-required" ? "setup" : "login")}</h1>
    </main>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      {Showcase && (
        <Route
          path="/dev/design-system"
          element={
            <Suspense>
              <Showcase />
            </Suspense>
          }
        />
      )}
      <Route element={<SessionGate />}>
        <Route element={<GuestRoute setup />}>
          <Route path="/setup" element={<AuthPlaceholder />} />
        </Route>
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<AuthPlaceholder />} />
        </Route>
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<HomePage />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
