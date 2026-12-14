import { useDashboardLabels } from "@/core/dashboard";

const labels = {
  discard: [
    "Discard unsaved changes?",
    "Отменить несохранённые изменения?",
    "Saqlanmagan o‘zgarishlar bekor qilinsinmi?",
  ],
  discardChanges: [
    "Discard changes",
    "Отменить изменения",
    "O‘zgarishlarni bekor qilish",
  ],
  keepEditing: [
    "Keep editing",
    "Продолжить редактирование",
    "Tahrirlashni davom ettirish",
  ],
  discovery: [
    "Find and manage dashboards you can access.",
    "Находите доступные дашборды и управляйте ими.",
    "Ruxsat berilgan dashboardlarni toping va boshqaring.",
  ],
  empty: [
    "No accessible dashboards",
    "Нет доступных дашбордов",
    "Ruxsat berilgan dashboardlar yo‘q",
  ],
  noDashboards: [
    "No saved dashboards",
    "Нет сохранённых дашбордов",
    "Saqlangan dashboardlar yo‘q",
  ],
  noMatches: [
    "No matching dashboards",
    "Дашборды не найдены",
    "Mos dashboard topilmadi",
  ],
  all: ["All collections", "Все коллекции", "Barcha kolleksiyalar"],
  updated: ["Updated", "Обновлено", "Yangilangan"],
  sort: ["Sort by", "Сортировка", "Saralash"],
  actions: ["Actions", "Действия", "Amallar"],
  metadata: [
    "Edit metadata or move",
    "Изменить свойства или переместить",
    "Ma’lumotni tahrirlash yoki ko‘chirish",
  ],
  duplicate: ["Duplicate", "Дублировать", "Nusxalash"],
  removeDashboard: [
    "Delete dashboard",
    "Удалить дашборд",
    "Dashboardni o‘chirish",
  ],
  deleteDescription: [
    "Referenced questions will be kept.",
    "Связанные вопросы сохранятся.",
    "Bog‘langan savollar saqlanadi.",
  ],
  emptyCards: [
    "This dashboard has no cards.",
    "В этом дашборде нет карточек.",
    "Bu dashboardda kartalar yo‘q.",
  ],
  refresh: ["Refresh", "Обновить", "Yangilash"],
  refreshing: ["Refreshing", "Обновление", "Yangilanmoqda"],
  auto: [
    "Session auto-refresh",
    "Автообновление сеанса",
    "Seansda avtomatik yangilash",
  ],
  savedInterval: [
    "Saved interval",
    "Сохранённый интервал",
    "Saqlangan interval",
  ],
  expand: ["Expand card", "Развернуть карточку", "Kartani kengaytirish"],
  openQuestion: [
    "Open question without dashboard filters",
    "Открыть вопрос без фильтров дашборда",
    "Savolni dashboard filtrlarisiz ochish",
  ],
  export: [
    "Export filtered results",
    "Экспорт с фильтрами",
    "Filtrlangan natijalarni yuklash",
  ],
  exportLimit: [
    "Exports are subject to the source row limit.",
    "Экспорт ограничен лимитом строк источника.",
    "Eksport manbaning qator limitiga amal qiladi.",
  ],
  reset: ["Reset filters", "Сбросить фильтры", "Filtrlarni tiklash"],
  filters: ["Dashboard filters", "Фильтры дашборда", "Dashboard filtrlari"],
  active: ["Active", "Активен", "Faol"],
  mapped: ["Mapped cards", "Связанные карточки", "Bog‘langan kartalar"],
  deleteAction: ["Delete", "Удалить", "O‘chirish"],
  close: ["Close", "Закрыть", "Yopish"],
  noValues: [
    "No matching values",
    "Нет подходящих значений",
    "Mos qiymatlar yo‘q",
  ],
} as const;

export function useViewerLabels() {
  const base = useDashboardLabels();
  const index = base.locale.startsWith("ru")
    ? 1
    : base.locale.startsWith("uz")
      ? 2
      : 0;
  return { ...base, v: (key: keyof typeof labels) => labels[key][index] };
}
