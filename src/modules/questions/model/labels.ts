import { useTranslation } from "react-i18next";

import type { Variant } from "@/core/visualization";

const variants: Record<Variant, readonly [string, string, string]> = {
  table: ["Table", "Таблица", "Jadval"],
  kpi: ["KPI", "KPI", "KPI"],
  vertical: ["Vertical bar", "Вертикальные столбцы", "Vertikal ustunli"],
  horizontal: [
    "Horizontal bar",
    "Горизонтальные столбцы",
    "Gorizontal ustunli",
  ],
  stacked_bar: ["Stacked bar", "Столбцы с накоплением", "Yig‘ma ustunli"],
  line: ["Line", "Линейная", "Chiziqli"],
  area: ["Area", "С областями", "Maydonli"],
  pie: ["Pie", "Круговая", "Doiraviy"],
  donut: ["Donut", "Кольцевая", "Halqali"],
  pivot: ["Pivot table", "Сводная таблица", "Yig‘ma jadval"],
};
const labels = {
  addDashboard: [
    "Add to dashboard",
    "Добавить на дашборд",
    "Dashboardga qo‘shish",
  ],
  intro: [
    "Find and manage saved analytical questions.",
    "Находите сохранённые запросы и управляйте ими.",
    "Saqlangan tahliliy savollarni toping va boshqaring.",
  ],
  source: ["Data source", "Источник", "Ma’lumot manbasi"],
  name: ["Name", "Название", "Nomi"],
  type: ["Type", "Тип", "Turi"],
  view: ["Visualization", "Визуализация", "Vizualizatsiya"],
  sort: ["Sort by", "Сортировка", "Saralash"],
  updated: ["Updated", "Обновлено", "Yangilangan"],
  search: ["Search questions", "Поиск вопросов", "Savollarni qidirish"],
  all: ["All", "Все", "Barchasi"],
  clear: ["Clear filters", "Сбросить фильтры", "Filtrlarni tozalash"],
  none: [
    "No saved questions available",
    "Нет доступных сохранённых вопросов",
    "Ochiladigan saqlangan savollar yo‘q",
  ],
  noMatch: [
    "No questions match these filters",
    "Нет вопросов по этим фильтрам",
    "Filtrlarga mos savollar yo‘q",
  ],
  noSearch: [
    "No questions match your search",
    "Поиск не нашёл вопросов",
    "Qidiruvga mos savollar yo‘q",
  ],
  count: ["Questions shown", "Показано вопросов", "Ko‘rsatilgan savollar"],
  actions: ["Question actions", "Действия с вопросом", "Savol amallari"],
  open: ["Open", "Открыть", "Ochish"],
  metadata: ["Edit details", "Изменить сведения", "Tafsilotlarni tahrirlash"],
  duplicate: ["Duplicate", "Дублировать", "Nusxalash"],
  move: [
    "Move to collection",
    "Переместить в коллекцию",
    "Kolleksiyaga ko‘chirish",
  ],
  delete: ["Delete question", "Удалить вопрос", "Savolni o‘chirish"],
  consequence: [
    "Dashboard cards referencing this question will remain without a question.",
    "Карточки на дашбордах останутся без связанного вопроса.",
    "Bu savolga bog‘langan panel kartalari savolsiz qoladi.",
  ],
  uncategorized: ["No collection", "Без коллекции", "Kolleksiyasiz"],
  description: ["Description", "Описание", "Tavsif"],
  ttl: [
    "Cache TTL in seconds (0–86400)",
    "Время кеширования в секундах (0–86400)",
    "Kesh muddati soniyalarda (0–86400)",
  ],
  save: ["Save", "Сохранить", "Saqlash"],
  cancel: ["Cancel", "Отмена", "Bekor qilish"],
  invalid: [
    "Check the name, description and cache TTL.",
    "Проверьте название, описание и время кеширования.",
    "Nom, tavsif va kesh muddatini tekshiring.",
  ],
  notFound: [
    "Question unavailable",
    "Вопрос недоступен",
    "Savol mavjud emas yoki unga ruxsat yo‘q",
  ],
  stop: ["Cancel query", "Отменить запрос", "So‘rovni bekor qilish"],
  stopping: [
    "Cancellation requested",
    "Запрошена отмена",
    "Bekor qilish so‘raldi",
  ],
  cancelFailed: [
    "Could not cancel the query",
    "Не удалось отменить запрос",
    "So‘rovni bekor qilib bo‘lmadi",
  ],
  refresh: ["Run again", "Выполнить снова", "Qayta bajarish"],
  results: ["Results", "Результаты", "Natijalar"],
  rows: ["Returned rows", "Получено строк", "Qaytgan qatorlar"],
  cached: ["Cached", "Из кеша", "Keshdan"],
  truncated: [
    "Results and exports are subject to the source row limit.",
    "Результаты и экспорт ограничены лимитом строк источника.",
    "Natijalar va eksport manbadagi qatorlar limiti bilan cheklanadi.",
  ],
  invalidViz: [
    "Saved visualization settings are invalid. Showing the result table.",
    "Настройки визуализации недействительны. Показана таблица результатов.",
    "Vizualizatsiya sozlamalari yaroqsiz. Natijalar jadvali ko‘rsatilmoqda.",
  ],
  empty: [
    "No rows returned",
    "Запрос не вернул строк",
    "So‘rov qator qaytarmadi",
  ],
  unavailable: [
    "The source or a referenced object may be unavailable.",
    "Источник или связанный объект может быть недоступен.",
    "Manba yoki so‘rovdagi obyekt mavjud bo‘lmasligi mumkin.",
  ],
  previous: [
    "Showing the previous result.",
    "Показан предыдущий результат.",
    "Oldingi natija ko‘rsatilmoqda.",
  ],
  export: ["Export result", "Экспорт результата", "Natijani eksport qilish"],
  exported: [
    "Download started",
    "Скачивание началось",
    "Yuklab olish boshlandi",
  ],
  noSource: [
    "No data sources are available for creating questions.",
    "Нет доступных источников для создания вопросов.",
    "Savol yaratish uchun ruxsat berilgan manba yo‘q.",
  ],
  destination: ["Find a collection", "Поиск коллекции", "Kolleksiyani topish"],
} as const;

export function useQuestionLabels() {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? "en";
  const index = locale.startsWith("ru") ? 1 : locale.startsWith("uz") ? 2 : 0;
  return {
    t,
    locale,
    variantLabel: (variant: Variant) => variants[variant][index],
    l: (key: keyof typeof labels) => labels[key][index],
  };
}
