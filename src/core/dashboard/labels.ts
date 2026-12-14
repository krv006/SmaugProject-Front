import { useTranslation } from "react-i18next";
const labels = {
  addCard: ["Add card", "Добавить карточку", "Karta qo‘shish"],
  savedQuestion: ["Saved question", "Сохранённый вопрос", "Saqlangan savol"],
  search: [
    "Find a saved question",
    "Поиск сохранённого вопроса",
    "Saqlangan savolni topish",
  ],
  nothing: [
    "No matching saved questions",
    "Подходящих вопросов нет",
    "Mos savol topilmadi",
  ],
  markdown: ["Markdown text", "Текст Markdown", "Markdown matni"],
  addFilter: ["Add filter", "Добавить фильтр", "Filtr qo‘shish"],
  settings: [
    "Dashboard settings",
    "Настройки дашборда",
    "Dashboard sozlamalari",
  ],
  save: ["Save", "Сохранить", "Saqlash"],
  cancel: ["Cancel", "Отмена", "Bekor qilish"],
  editing: ["Editing", "Редактирование", "Tahrirlash"],
  dirty: [
    "Unsaved changes",
    "Несохранённые изменения",
    "Saqlanmagan o‘zgarishlar",
  ],
  preview: [
    "Save this card to preview its results.",
    "Сохраните карточку, чтобы увидеть результат.",
    "Natijani ko‘rish uchun kartani saqlang.",
  ],
  savedMapping: [
    "Save filter definitions and mappings to preview the changes.",
    "Сохраните фильтры и привязки для предпросмотра.",
    "O‘zgarishlarni ko‘rish uchun filtrlar va bog‘lanishlarni saqlang.",
  ],
  empty: [
    "Add a saved question or Markdown text to start.",
    "Добавьте сохранённый вопрос или текст Markdown.",
    "Boshlash uchun saqlangan savol yoki Markdown matn qo‘shing.",
  ],
  refresh: ["Refresh results", "Обновить результаты", "Natijalarni yangilash"],
  name: ["Name", "Название", "Nomi"],
  description: ["Description", "Описание", "Tavsif"],
  personal: ["Personal collection", "Личная коллекция", "Shaxsiy kolleksiya"],
  interval: ["Refresh interval", "Интервал обновления", "Yangilash oralig‘i"],
  off: ["Off", "Выкл.", "O‘chiq"],
  minutes: ["min", "мин", "daq"],
  cardActions: ["Card actions", "Действия с карточкой", "Karta amallari"],
  replace: ["Replace question", "Заменить вопрос", "Savolni almashtirish"],
  configure: ["Map filters", "Связать фильтры", "Filtrlarni bog‘lash"],
  remove: ["Remove", "Удалить", "Olib tashlash"],
  duplicate: ["Duplicate", "Дублировать", "Nusxalash"],
  open: ["Open question", "Открыть вопрос", "Savolni ochish"],
  drag: ["Move card", "Переместить карточку", "Kartani siljitish"],
  unavailable: [
    "Question unavailable",
    "Вопрос недоступен",
    "Savol mavjud emas",
  ],
  edit: ["Edit dashboard", "Редактировать дашборд", "Dashboardni tahrirlash"],
  textEdit: ["Edit text", "Редактировать текст", "Matnni tahrirlash"],
  apply: ["Apply", "Применить", "Qo‘llash"],
  noMapping: ["Unmapped", "Без привязки", "Bog‘lanmagan"],
  fieldsMissing: [
    "Compatible source fields are unavailable. Existing mappings are preserved.",
    "Совместимые поля недоступны. Существующие привязки сохранены.",
    "Mos manba ustunlari mavjud emas. Joriy bog‘lanishlar saqlanadi.",
  ],
  filterType: ["Filter type", "Тип фильтра", "Filtr turi"],
  date: ["Date range", "Диапазон дат", "Sana oralig‘i"],
  category: ["Category", "Категория", "Kategoriya"],
  number: ["Numeric range", "Числовой диапазон", "Son oralig‘i"],
  invalid: [
    "Check the entered values.",
    "Проверьте введённые значения.",
    "Kiritilgan qiymatlarni tekshiring.",
  ],
  clear: ["Clear", "Очистить", "Tozalash"],
  from: ["From", "От", "Dan"],
  to: ["To", "До", "Gacha"],
  noMatchingValues: [
    "No matching values",
    "Нет подходящих значений",
    "Mos qiymatlar yo‘q",
  ],
  valuesMissing: [
    "Cached values unavailable",
    "Кешированные значения недоступны",
    "Keshlangan qiymatlar mavjud emas",
  ],
  old: ["Previous result", "Предыдущий результат", "Oldingi natija"],
  truncated: [
    "Results were truncated.",
    "Результат усечён.",
    "Natijalar qisqartirilgan.",
  ],
  notFound: [
    "Dashboard unavailable",
    "Дашборд недоступен",
    "Dashboard mavjud emas yoki unga ruxsat yo‘q",
  ],
  noResults: ["No rows returned", "Строки не получены", "Qatorlar qaytmadi"],
  invalidSettings: [
    "Saved visualization settings are invalid. Showing the table.",
    "Настройки визуализации недействительны. Показана таблица.",
    "Vizualizatsiya sozlamalari yaroqsiz. Jadval ko‘rsatilmoqda.",
  ],
  defaultValue: ["Default value", "Значение по умолчанию", "Standart qiymat"],
  chooseDashboard: [
    "Add to dashboard",
    "Добавить на дашборд",
    "Dashboardga qo‘shish",
  ],
} as const;
export function useDashboardLabels() {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? "en";
  const index = locale.startsWith("ru") ? 1 : locale.startsWith("uz") ? 2 : 0;
  return { t, locale, l: (key: keyof typeof labels) => labels[key][index] };
}
