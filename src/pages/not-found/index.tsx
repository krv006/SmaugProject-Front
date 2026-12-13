import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Button } from "@/shared/ui/button";

export function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <main className="mx-auto max-w-xl space-y-4 px-6 py-16">
      <h1 className="text-3xl font-semibold">{t("notFound")}</h1>
      <Button asChild>
        <Link to="/">{t("backHome")}</Link>
      </Button>
    </main>
  );
}
