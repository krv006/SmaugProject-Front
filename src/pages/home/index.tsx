import { useTranslation } from "react-i18next";

export function HomePage() {
  const { t } = useTranslation();

  return (
    <main className="mx-auto max-w-xl space-y-3 px-6 py-16">
      <h1 className="text-3xl font-semibold">Smaug</h1>
      <p className="text-muted-foreground">{t("ready")}</p>
    </main>
  );
}
