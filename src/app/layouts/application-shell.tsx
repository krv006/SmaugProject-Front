import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/core/auth";
import type { UserOut } from "@/shared/api";
import { AppSidebar } from "@/widgets/app-sidebar";
import { AppHeader } from "@/widgets/app-header";
import { useNavigation, restricted } from "@/modules/navigation";
import { TooltipProvider } from "@/shared/ui/tooltip";
import { Button } from "@/shared/ui/button";

export function ApplicationShell() {
  const { session } = useAuth();
  return session.status === "authenticated" ? (
    <Shell user={session.user} />
  ) : null;
}

function Shell({ user }: { user: UserOut }) {
  const { t, i18n } = useTranslation();
  useEffect(() => {
    void i18n.changeLanguage(user.locale);
  }, [i18n, user.locale]);
  const nav = useNavigation(user);
  const key = "smaug.sidebar." + user.id;
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(key) === "collapsed";
    } catch {
      return false;
    }
  });
  const [tablet, setTablet] = useState(
    () => window.matchMedia("(max-width: 1100px)").matches,
  );
  const [tabletExpanded, setTabletExpanded] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 1100px)");
    const resize = (event: MediaQueryListEvent) => {
      setTablet(event.matches);
      setTabletExpanded(false);
    };
    media.addEventListener("change", resize);
    return () => media.removeEventListener("change", resize);
  }, []);
  const tabletDashboard =
    tablet && (nav.route === "dashboards" || nav.route === "dashboard");
  function toggle() {
    if (tabletDashboard) {
      setTabletExpanded((value) => !value);
      return;
    }
    setCollapsed(!collapsed);
    try {
      localStorage.setItem(key, collapsed ? "expanded" : "collapsed");
    } catch {
      /* Storage is optional. */
    }
  }
  const { dependency, denied, crumbs } = nav;
  return (
    <TooltipProvider delayDuration={250}>
      <div className="flex h-dvh overflow-hidden text-[13px] leading-[18px]">
        <AppSidebar
          nav={nav}
          collapsed={tabletDashboard ? !tabletExpanded : collapsed}
          toggle={toggle}
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <AppHeader user={user} nav={nav} />
          <div key={crumbs.at(-1)?.to} className="min-h-0 flex-1 overflow-auto">
            {dependency?.isPending ? (
              <p role="status" className="p-6">
                {t("loading")}
              </p>
            ) : dependency?.isError && !restricted(dependency.error) ? (
              <div className="p-6" role="alert">
                {t("loadFailed")}{" "}
                <Button onClick={() => void dependency.refetch()}>
                  {t("retry")}
                </Button>
              </div>
            ) : denied || dependency?.isError ? (
              <p role="alert" className="p-6">
                {t("forbidden")}
              </p>
            ) : (
              <Outlet context={nav} />
            )}
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}
