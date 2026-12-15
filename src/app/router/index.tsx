import { AuthLayout, RouteLoading } from "@/app/layouts/auth-layout";

import { paths } from "@/modules/navigation";
import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import { NotFoundPage } from "@/pages/not-found";
import { GuestRoute, ProtectedRoute, SessionGate } from "./guards";

const Showcase = import.meta.env.DEV
  ? lazy(() => import("@/pages/design-system"))
  : null;

const AuthPage = lazy(() => import("@/pages/auth"));
const QuestionPage = lazy(() => import("@/pages/questions"));
const Dashboards = lazy(() => import("@/pages/dashboards"));
const Collections = lazy(() => import("@/pages/collections"));
const SavedQuestions = lazy(() => import("@/pages/questions/saved"));
const Explorer = lazy(() => import("@/pages/data-explorer"));
const Files = lazy(() => import("@/pages/files"));
const Sources = lazy(() => import("@/pages/data-sources"));
const Administration = lazy(() => import("@/pages/administration"));
const Profile = lazy(() => import("@/pages/profile"));
const HomePage = lazy(() => import("@/pages/home"));
const Shell = lazy(async () => ({
  default: (await import("@/app/layouts/application-shell")).ApplicationShell,
}));
const adminRoutes: readonly string[] = [
  paths.administration,
  paths.users,
  paths.groups,
  paths.permissions,
  paths.userDetail,
  paths.groupDetail,
];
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
        <Route element={<AuthLayout />}>
          <Route element={<GuestRoute setup />}>
            <Route path="/setup" element={<AuthPage key="setup" setup />} />
          </Route>
          <Route element={<GuestRoute />}>
            <Route path="/login" element={<AuthPage key="login" />} />
          </Route>
        </Route>
        <Route element={<ProtectedRoute />}>
          <Route
            element={
              <Suspense fallback={<RouteLoading />}>
                <Shell />
              </Suspense>
            }
          >
            <Route element={<ProtectedRoute roles={["admin"]} />}>
              {adminRoutes.map((path) => (
                <Route
                  key={path}
                  path={path}
                  element={
                    <Suspense fallback={<RouteLoading />}>
                      <Administration />
                    </Suspense>
                  }
                />
              ))}
            </Route>
            {Object.entries(paths)
              .filter(([, path]) => !adminRoutes.includes(path))
              .map(([key, path]) => (
                <Route
                  key={key}
                  path={path}
                  element={
                    key === "home" ? (
                      <Suspense fallback={<RouteLoading />}>
                        <HomePage />
                      </Suspense>
                    ) : [
                        "dashboards",
                        "dashboard",
                        "dashboardEdit",
                        "newDashboard",
                      ].includes(key) ? (
                      <Suspense fallback={<RouteLoading />}>
                        <Dashboards />
                      </Suspense>
                    ) : ["collections", "collection", "newCollection"].includes(
                        key,
                      ) ? (
                      <Suspense fallback={<RouteLoading />}>
                        <Collections />
                      </Suspense>
                    ) : ["questions", "question"].includes(key) ? (
                      <Suspense fallback={<RouteLoading />}>
                        <SavedQuestions />
                      </Suspense>
                    ) : ["visual", "sql", "questionEdit"].includes(key) ? (
                      <Suspense fallback={<RouteLoading />}>
                        <QuestionPage />
                      </Suspense>
                    ) : key === "explorer" ? (
                      <Suspense fallback={<RouteLoading />}>
                        <Explorer />
                      </Suspense>
                    ) : ["files", "file", "upload"].includes(key) ? (
                      <Suspense fallback={<RouteLoading />}>
                        <Files />
                      </Suspense>
                    ) : ["sources", "source", "connect"].includes(key) ? (
                      <Suspense fallback={<RouteLoading />}>
                        <Sources />
                      </Suspense>
                    ) : (
                      <Suspense fallback={<RouteLoading />}>
                        <Profile />
                      </Suspense>
                    )
                  }
                />
              ))}
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
