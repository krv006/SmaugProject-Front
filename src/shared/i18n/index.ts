import i18n from "i18next";
import { initReactI18next } from "react-i18next";

const resources = {
  uz: {
    translation: {
      ready: "Ilova ishga tayyor.",
      initializing: "Sessiya tekshirilmoqda…",
      sessionFailed: "Sessiyani tekshirib bo‘lmadi.",
      retry: "Qayta urinish",
      forbidden: "Kirishga ruxsat yo‘q.",
      expired: "Sessiya tugadi. Qayta kiring.",
      setup: "Dastlabki sozlash",
      login: "Kirish",
      notFound: "Sahifa topilmadi",
      backHome: "Bosh sahifaga qaytish",
    },
  },
  ru: {
    translation: {
      ready: "Приложение готово к запуску.",
      initializing: "Проверка сеанса…",
      sessionFailed: "Не удалось проверить сеанс.",
      retry: "Повторить",
      forbidden: "Доступ запрещён.",
      expired: "Сеанс завершён. Войдите снова.",
      setup: "Первичная настройка",
      login: "Вход",
      notFound: "Страница не найдена",
      backHome: "На главную",
    },
  },
  en: {
    translation: {
      ready: "The application is ready.",
      initializing: "Checking session…",
      sessionFailed: "Could not check the session.",
      retry: "Retry",
      forbidden: "Access denied.",
      expired: "Session expired. Sign in again.",
      setup: "Initial setup",
      login: "Sign in",
      notFound: "Page not found",
      backHome: "Back to home",
    },
  },
};

export async function initializeLocale() {
  await i18n.use(initReactI18next).init({
    resources,
    lng: "uz",
    fallbackLng: "uz",
    interpolation: { escapeValue: false },
  });
  document.documentElement.lang = i18n.resolvedLanguage ?? "uz";
}

export { i18n };
