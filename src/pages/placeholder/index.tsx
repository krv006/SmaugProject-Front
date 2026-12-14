import { Link, useOutletContext } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { paths, type Navigation } from "@/modules/navigation";

export function Placeholder() {
  const { t } = useTranslation();
  const { crumbs, route } = useOutletContext<Navigation>();
  const parent = crumbs.at(-2);
  return (
    <main className="p-6">
      <Card className="max-w-3xl items-start gap-3 p-6">
        <h1 className="section-title wrap-anywhere">{crumbs.at(-1)?.name}</h1>
        <p className="text-secondary-text">{t("pending")}</p>
        {route === "administration" && (
          <Button asChild>
            <Link to={paths.sources}>{t("sources")}</Link>
          </Button>
        )}
        <Button size="sm" variant="secondary" asChild>
          <Link to={parent?.to ?? "/"}>{parent?.name ?? t("backHome")}</Link>
        </Button>
      </Card>
    </main>
  );
}
