import { Suspense, type ReactNode } from "react";
import { Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChartLine, LoaderCircle, ServerOff, RotateCw } from "lucide-react";
import { useAuth } from "@/core/auth";
import { HttpError } from "@/shared/api";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";

export function AuthLayout({ children }: { children?: ReactNode }) {
  const { i18n, t } = useTranslation();
  return (
    <div className="min-h-dvh bg-canvas p-4 sm:p-6 flex flex-col text-sm">
      <header className="mx-auto w-full max-w-[1392px] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 font-semibold text-[15px] tracking-[-0.015em]">
          <span className="grid place-items-center size-6 rounded-md bg-primary text-primary-foreground">
            <ChartLine size={14} strokeWidth={2.25} />
          </span>
          Smaug
        </div>
        <div
          role="group"
          aria-label={t("language")}
          className="inline-flex rounded-md bg-surface border p-0.5 text-xs"
        >
          {Object.entries({
            uz: "O‘zbekcha",
            ru: "Русский",
            en: "English",
          }).map(([code, label]) => (
            <button
              key={code}
              lang={code}
              aria-pressed={i18n.language === code}
              onClick={() => void i18n.changeLanguage(code)}
              className="rounded-sm h-[26px] px-2.5 text-secondary-text hover:text-foreground aria-pressed:text-primary aria-pressed:bg-primary-subtle aria-pressed:font-medium"
            >
              {label}
            </button>
          ))}
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center py-8">
        <Suspense fallback={<RouteLoading />}>
          {children ?? <Outlet />}
        </Suspense>
      </main>
      <footer className="text-center text-xs text-muted-foreground">
        {t("auth.footer")}
      </footer>
    </div>
  );
}

export function RouteLoading() {
  const { t } = useTranslation();
  return (
    <div role="status" className="grid place-items-center p-8 text-primary">
      <LoaderCircle className="size-5 animate-spin" />
      <span className="sr-only">{t("loading")}</span>
    </div>
  );
}
export function Bootstrap() {
  const { session, retry } = useAuth();
  const { t } = useTranslation();
  const restoring = session.status === "initializing" && session.restoring;
  const error =
    session.status === "initialization-failed" &&
    session.error instanceof HttpError
      ? session.error
      : null;
  return (
    <section className="w-full max-w-[420px] rounded-lg bg-surface border p-6 sm:p-7 text-[13px] text-secondary-text">
      {session.status === "initialization-failed" ? (
        <div className="space-y-5">
          <div role="alert" className="space-y-2">
            <div className="grid size-10 place-items-center rounded-lg bg-danger-bg text-danger">
              <ServerOff size={20} />
            </div>
            <h1 className="page-title text-foreground">
              {t(
                error?.status === 403
                  ? "forbidden"
                  : error?.status === 429
                    ? "auth.limited"
                    : "auth.offline",
              )}
            </h1>
            <p>{t("sessionFailed")}</p>
            {(error?.status || error?.requestId) && (
              <p className="rounded-md border bg-canvas p-3 font-mono text-xs break-all">
                {error.status && "HTTP " + error.status}{" "}
                {error.requestId && t("auth.id") + " · " + error.requestId}
              </p>
            )}
          </div>
          <Button className="w-full min-h-9" onClick={() => void retry()}>
            <RotateCw />
            {t("retry")}
          </Button>
          <p className="border-t pt-3">{t("auth.support")}</p>
        </div>
      ) : (
        <div role="status" className="space-y-5">
          <div>
            <p className="flex items-center gap-2 text-lg font-semibold text-foreground">
              <LoaderCircle className="size-5 animate-spin text-primary" />
              {t(restoring ? "auth.restoring" : "auth.starting")}
            </p>
            <p className="mt-1">
              {t(restoring ? "initializing" : "auth.checking")}
            </p>
          </div>
          <div aria-hidden className="space-y-3">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-9" />
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-9" />
            <Skeleton className="h-9 bg-primary-subtle" />
          </div>
          <p className="border-t pt-3 font-mono text-xs">
            {restoring ? "✓ " + t("auth.verified") : "GET /api/v1/setup/status"}
          </p>
        </div>
      )}
    </section>
  );
}
