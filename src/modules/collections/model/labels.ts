import { useTranslation } from "react-i18next";

const labels = {
  intro: [
    "Organize saved questions and dashboards in collections.",
    "Организуйте сохранённые вопросы и дашборды в коллекциях.",
    "Saqlangan savollar va panellarni kolleksiyalarga joylang.",
  ],
  search: ["Search collections", "Поиск коллекций", "Kolleksiyalarni qidirish"],
  content: [
    "Search this collection",
    "Поиск в этой коллекции",
    "Shu kolleksiyada qidirish",
  ],
  all: ["All content", "Всё содержимое", "Barcha tarkib"],
  name: ["Name", "Название", "Nomi"],
  type: ["Type", "Тип", "Turi"],
  updated: ["Updated", "Обновлено", "Yangilangan"],
  clear: ["Clear filters", "Сбросить фильтры", "Filtrlarni tozalash"],
  sharedEmpty: [
    "No accessible shared collections.",
    "Нет доступных общих коллекций.",
    "Ochiladigan umumiy kolleksiyalar yo‘q.",
  ],
  empty: [
    "This collection is empty.",
    "Коллекция пуста.",
    "Bu kolleksiya bo‘sh.",
  ],
  emptyWrite: [
    "Create content using the New menu.",
    "Добавьте содержимое через меню создания.",
    "Yangi menyusidan tarkib qo‘shing.",
  ],
  noResults: [
    "No matching content.",
    "Совпадений нет.",
    "Mos tarkib topilmadi.",
  ],
  unavailable: [
    "Collection unavailable",
    "Коллекция недоступна",
    "Kolleksiya mavjud emas yoki unga ruxsat yo‘q",
  ],
  actions: [
    "Collection actions",
    "Действия с коллекцией",
    "Kolleksiya amallari",
  ],
  edit: [
    "Rename collection",
    "Переименовать коллекцию",
    "Kolleksiya nomini o‘zgartirish",
  ],
  moveContent: [
    "Move to collection",
    "Переместить в коллекцию",
    "Kolleksiyaga ko‘chirish",
  ],
  move: ["Move collection", "Переместить коллекцию", "Kolleksiyani ko‘chirish"],
  delete: ["Delete collection", "Удалить коллекцию", "Kolleksiyani o‘chirish"],
  confirmDelete: [
    "Only empty collections can be deleted. Move their contents first.",
    "Удалить можно только пустую коллекцию. Сначала переместите её содержимое.",
    "Faqat bo‘sh kolleksiyani o‘chirish mumkin. Avval tarkibini ko‘chiring.",
  ],
  conflict: [
    "The collection cannot be deleted while it contains items.",
    "Нельзя удалить коллекцию с содержимым.",
    "Tarkibi bor kolleksiyani o‘chirib bo‘lmaydi.",
  ],
  root: ["Top level", "Верхний уровень", "Yuqori daraja"],
  destination: [
    "Search destinations",
    "Поиск места назначения",
    "Manzilni qidirish",
  ],
  save: ["Save", "Сохранить", "Saqlash"],
  cancel: ["Cancel", "Отмена", "Bekor qilish"],
  invalid: [
    "Enter a name of 1 to 200 characters.",
    "Введите название от 1 до 200 символов.",
    "1 dan 200 belgigacha nom kiriting.",
  ],
  discard: [
    "Discard unsaved changes?",
    "Сбросить несохранённые изменения?",
    "Saqlanmagan o‘zgarishlar bekor qilinsinmi?",
  ],
  group: ["Group", "Группа", "Guruh"],
  none: ["No access", "Нет доступа", "Ruxsat yo‘q"],
  view: ["View", "Просмотр", "Ko‘rish"],
  write: ["Edit", "Редактирование", "Tahrirlash"],
  semantics: [
    "View grants access to saved content. Edit also allows authors to manage content. Source access is separate. New child collections copy the current grants once.",
    "Просмотр даёт доступ к сохранённому содержимому. Редактирование позволяет авторам управлять содержимым. Доступ к источникам выдаётся отдельно. Новая вложенная коллекция получает копию текущих разрешений.",
    "Ko‘rish saqlangan tarkibni ochadi. Tahrirlash mualliflarga tarkibni boshqarish imkonini beradi. Manba ruxsati alohida beriladi. Yangi ichki kolleksiyaga joriy ruxsatlar bir marta nusxalanadi.",
  ],
  groupsEmpty: [
    "No groups available.",
    "Нет доступных групп.",
    "Guruhlar mavjud emas.",
  ],
  stalePermissions: [
    "Permissions have changed. Reopen this dialog before saving.",
    "Разрешения изменились. Откройте окно заново перед сохранением.",
    "Ruxsatlar o‘zgargan. Saqlashdan oldin oynani qayta oching.",
  ],
  unsaved: [
    "Unsaved changes",
    "Несохранённые изменения",
    "Saqlanmagan o‘zgarishlar",
  ],
  tooMany: [
    "Select access for up to 200 groups.",
    "Выберите доступ не более чем для 200 групп.",
    "Ko‘pi bilan 200 guruhga ruxsat tanlang.",
  ],
} as const;

export function useCollectionLabels() {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? "en";
  const index = locale.startsWith("ru") ? 1 : locale.startsWith("uz") ? 2 : 0;
  return { t, locale, l: (key: keyof typeof labels) => labels[key][index] };
}
