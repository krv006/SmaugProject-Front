import { analyticalWords, useQueryLocale } from "@/core/query/labels";
const labels = {
  ...analyticalWords,
  syntaxError: [
    "Check the SQL syntax for the selected dialect.",
    "Tanlangan dialekt uchun SQL sintaksisini tekshiring.",
    "Проверьте синтаксис SQL для выбранного диалекта.",
  ],
  relationError: [
    "A referenced table or view is unavailable. Check the source schema.",
    "Ko‘rsatilgan jadval yoki ko‘rinish mavjud emas. Manba sxemasini tekshiring.",
    "Указанная таблица или представление недоступны. Проверьте схему.",
  ],
  columnError: [
    "A referenced column is unavailable. Check its name and table alias.",
    "Ko‘rsatilgan ustun mavjud emas. Ustun nomi va jadval aliasini tekshiring.",
    "Указанный столбец недоступен. Проверьте его имя и псевдоним таблицы.",
  ],
  connectionError: [
    "The data source connection failed.",
    "Ma’lumot manbasiga ulanib bo‘lmadi.",
    "Не удалось подключиться к источнику данных.",
  ],
  ...{
    newSql: ["New SQL question", "Yangi SQL savol", "Новый SQL-вопрос"],
    schema: ["Schema browser", "Sxemalar brauzeri", "Обозреватель схем"],
    source: ["Data source", "Ma’lumot manbasi", "Источник данных"],
    chooseSource: [
      "Choose data source",
      "Manbani tanlang",
      "Выберите источник",
    ],
    noSource: [
      "No SQL sources are available",
      "SQL ruxsatli manbalar yo‘q",
      "Нет источников с доступом SQL",
    ],
    searchSources: [
      "Search sources",
      "Manbalarni qidirish",
      "Поиск источников",
    ],
    searchSchema: [
      "Search schemas, tables and columns",
      "Sxema, jadval va ustunlarni qidiring",
      "Поиск схем, таблиц и столбцов",
    ],
    emptySchema: [
      "No matching schema objects",
      "Mos sxema obyektlari yo‘q",
      "Подходящих объектов схемы нет",
    ],
    insert: [
      "Insert identifier",
      "Identifikatorni kiritish",
      "Вставить идентификатор",
    ],
    columns: ["Columns", "Ustunlar", "Столбцы"],
    table: ["Table", "Jadval", "Таблица"],
    view: ["View", "Ko‘rinish", "Представление"],
    openSchema: [
      "Show schema browser",
      "Sxemalarni ko‘rsatish",
      "Показать схемы",
    ],
    closeSchema: [
      "Collapse schema browser",
      "Sxemalarni yig‘ish",
      "Свернуть схемы",
    ],
    resizeSchema: [
      "Resize schema browser",
      "Sxema paneli kengligini o‘zgartirish",
      "Изменить ширину панели схем",
    ],
    resizeEditor: [
      "Resize editor and results",
      "Tahrirchi va natija balandligini o‘zgartirish",
      "Изменить высоту редактора и результатов",
    ],
    editor: ["SQL editor", "SQL tahrirlovchisi", "Редактор SQL"],
    focus: [
      "Expand editor",
      "Tahrirlovchini kengaytirish",
      "Развернуть редактор",
    ],
    unfocus: [
      "Restore layout",
      "Panel tartibini tiklash",
      "Восстановить панели",
    ],
    readOnly: [
      "Read-only SQL. Send one SELECT or WITH … SELECT statement.",
      "Faqat o‘qish uchun SQL. Bitta SELECT yoki WITH … SELECT yuboring.",
      "SQL только для чтения. Один запрос SELECT или WITH … SELECT.",
    ],
    readOnlyError: [
      "The database rejected the SQL as written. Check its syntax and use one read-only SELECT statement.",
      "SQL rad etildi. Sintaksisni tekshiring va bitta o‘qish uchun SELECT yuboring.",
      "SQL отклонён. Проверьте синтаксис и используйте один запрос SELECT только для чтения.",
    ],
    copy: ["Copy SQL", "SQL nusxalash", "Копировать SQL"],
    copied: ["SQL copied", "SQL nusxalandi", "SQL скопирован"],
    find: ["Find", "Qidirish", "Найти"],
    line: ["Line", "Qator", "Строка"],
    column: ["Column", "Ustun", "Столбец"],
    selected: ["Selected characters", "Tanlangan belgilar", "Выбрано символов"],
    runSelection: [
      "Run selection",
      "Tanlovni bajarish",
      "Выполнить выделенное",
    ],
    whole: [
      "Full query output",
      "To‘liq so‘rov natijasi",
      "Результат полного запроса",
    ],
    selectionOutput: [
      "Selection output",
      "Tanlangan SQL natijasi",
      "Результат выделенного SQL",
    ],
    selectionSave: [
      "Run the full query before saving this draft.",
      "Qoralamani saqlashdan oldin to‘liq so‘rovni bajaring.",
      "Перед сохранением выполните полный запрос.",
    ],
    runFull: [
      "Run full query",
      "To‘liq so‘rovni bajarish",
      "Выполнить полный запрос",
    ],
    maxSql: [
      "SQL is limited to 100,000 characters.",
      "SQL matni 100 000 belgigacha bo‘lishi mumkin.",
      "SQL ограничен 100 000 символами.",
    ],
    history: ["Query history", "So‘rovlar tarixi", "История запросов"],
    privateHistory: [
      "Your recent SQL executions",
      "Siz bajargan so‘nggi SQL so‘rovlari",
      "Ваши недавние выполнения SQL",
    ],
    noHistory: [
      "No SQL executions yet",
      "SQL so‘rovlari hali bajarilmagan",
      "Выполнений SQL пока нет",
    ],
    restore: ["Restore SQL", "SQL matnini tiklash", "Восстановить SQL"],
    restoreHint: [
      "Restore this SQL and replace the current draft?",
      "SQL matnini tiklab, joriy qoralamani almashtirasizmi?",
      "Восстановить SQL и заменить текущий черновик?",
    ],
    unavailable: [
      "Source unavailable",
      "Manbaga kirib bo‘lmaydi",
      "Источник недоступен",
    ],
    hiddenSql: [
      "SQL is unavailable for this entry.",
      "Bu yozuv uchun SQL matni mavjud emas.",
      "SQL для этой записи недоступен.",
    ],
    runningStatus: ["Running", "Bajarilmoqda", "Выполняется"],
    success: ["Success", "Bajarildi", "Готово"],
    failedStatus: ["Failed", "Xato", "Ошибка"],
    cancelledStatus: ["Cancelled", "Bekor qilindi", "Отменён"],
    timeoutStatus: ["Timed out", "Vaqt tugadi", "Тайм-аут"],
    sourceChanged: [
      "The SQL draft was kept. Check identifiers against the selected source.",
      "SQL qoralamasi saqlandi. Identifikatorlarni tanlangan manbaga moslang.",
      "Текст SQL сохранён. Проверьте идентификаторы для выбранного источника.",
    ],
    transition: [
      "Copied from Visual Query Builder",
      "Vizual konstruktordan nusxalandi",
      "Копия из визуального конструктора",
    ],
    oneWay: [
      "Changes here apply to this SQL draft.",
      "Bu yerdagi o‘zgarishlar SQL qoralamasiga tegishli.",
      "Изменения применяются к черновику SQL.",
    ],
    back: [
      "Return to visual draft",
      "Vizual qoralamaga qaytish",
      "Вернуться к визуальному черновику",
    ],
    loadEditor: [
      "Loading SQL editor…",
      "SQL tahrirlovchisi yuklanmoqda…",
      "Загрузка редактора SQL…",
    ],
  },
} as const;
export type SqlWord = keyof typeof labels;
export function useLabels() {
  const { t, locale, wordIndex } = useQueryLocale();
  return { t, locale, l: (key: SqlWord) => labels[key][wordIndex] };
}
