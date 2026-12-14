import { useTranslation } from "react-i18next";
export const analyticalWords = {
  resultsTable: ["Result table", "Natijalar jadvali", "Таблица результатов"],
  choose: ["Select", "Tanlang", "Выберите"],
  new: ["New question", "Yangi savol", "Новый вопрос"],
  draft: ["Draft", "Qoralama", "Черновик"],
  saved: ["Saved", "Saqlandi", "Сохранено"],
  title: ["Question name", "Savol nomi", "Название вопроса"],
  description: ["Description", "Tavsif", "Описание"],
  run: ["Run query", "So‘rovni bajarish", "Выполнить запрос"],
  again: ["Run again", "Qayta bajarish", "Выполнить снова"],
  save: ["Save question", "Savolni saqlash", "Сохранить вопрос"],
  update: ["Update question", "Savolni yangilash", "Обновить вопрос"],
  saveNew: [
    "Save as new",
    "Yangi savol sifatida saqlash",
    "Сохранить как новый",
  ],
  destination: [
    "Destination collection",
    "Saqlash kolleksiyasi",
    "Коллекция назначения",
  ],
  noCollections: [
    "No editable collections",
    "Tahrirlanadigan kolleksiyalar yo‘q",
    "Нет доступных для записи коллекций",
  ],
  unfiled: ["Without a collection", "Kolleksiyasiz", "Без коллекции"],
  ttl: [
    "Cache lifetime (seconds)",
    "Kesh muddati (soniya)",
    "Время жизни кэша (секунды)",
  ],
  ttlHint: [
    "Blank uses the default. 0 disables caching. Maximum 86,400.",
    "Bo‘sh bo‘lsa standart muddat. 0 keshni o‘chiradi. Maksimum 86 400.",
    "Пустое поле использует стандартный срок. 0 отключает кэш. Максимум 86 400.",
  ],
  discard: [
    "Discard changes?",
    "O‘zgarishlar bekor qilinsinmi?",
    "Отменить изменения?",
  ],
  discardHint: [
    "Unsaved question changes will be lost.",
    "Savoldagi saqlanmagan o‘zgarishlar yo‘qoladi.",
    "Несохранённые изменения вопроса будут потеряны.",
  ],
  leave: ["Discard and leave", "Bekor qilib chiqish", "Выйти без сохранения"],
  ready: ["Ready to run", "Bajarishga tayyor", "Готово к запуску"],
  running: ["Executing query", "So‘rov bajarilmoqda", "Запрос выполняется"],
  cancelRequest: ["Cancel query", "So‘rovni bekor qilish", "Отменить запрос"],
  cancelling: [
    "Requesting cancellation…",
    "Bekor qilish so‘ralmoqda…",
    "Отправляется запрос на отмену…",
  ],
  accepted: [
    "Cancellation accepted. Waiting for database confirmation.",
    "Bekor qilish qabul qilindi. Baza tasdig‘i kutilmoqda.",
    "Запрос на отмену принят. Ожидается подтверждение базы.",
  ],
  cancelFailed: [
    "Cancellation could not be confirmed. Waiting for the query response.",
    "Bekor qilish tasdiqlanmadi. So‘rov javobi kutilmoqda.",
    "Отмена не подтверждена. Ожидается ответ запроса.",
  ],
  terminal: [
    "The query has already finished. Waiting for its response.",
    "So‘rov tugagan. Javobi kutilmoqda.",
    "Запрос уже завершён. Ожидается его ответ.",
  ],
  completed: [
    "The query completed before cancellation.",
    "So‘rov bekor qilishdan oldin tugadi.",
    "Запрос завершился до отмены.",
  ],
  cancelled: ["Query cancelled", "So‘rov bekor qilindi", "Запрос отменён"],
  timeout: [
    "Query timed out. Narrow the filters or lower the row limit.",
    "So‘rov vaqti tugadi. Filtrlarni toraytiring yoki qator chegarasini kamaytiring.",
    "Истекло время запроса. Уточните фильтры или уменьшите лимит.",
  ],
  transport: [
    "Connection lost. Query outcome is unknown.",
    "Aloqa uzildi. So‘rov yakuni noma’lum.",
    "Соединение потеряно. Итог запроса неизвестен.",
  ],
  execution: ["Execution ID", "Bajarilish ID", "ID выполнения"],
  request: ["Request ID", "So‘rov ID", "ID запроса"],
  results: ["Results", "Natijalar", "Результаты"],
  returned: ["Returned rows", "Qaytgan qatorlar", "Возвращено строк"],
  cached: ["Cached", "Keshdan", "Из кэша"],
  truncated: [
    "The source capped the returned rows.",
    "Manba qaytarilgan qatorlarni chekladi.",
    "Источник ограничил число возвращённых строк.",
  ],
  stale: [
    "Results belong to an earlier query. Run the current query before saving.",
    "Natijalar oldingi so‘rovga tegishli. Saqlashdan oldin joriy so‘rovni bajaring.",
    "Результаты относятся к предыдущему запросу. Выполните текущий запрос перед сохранением.",
  ],
  emptyResults: [
    "No rows matched your query",
    "So‘rovga mos qatorlar yo‘q",
    "Нет строк, соответствующих запросу",
  ],
  visualize: ["Visualize", "Vizualizatsiya", "Визуализация"],
  suggested: [
    "Suggested visualization",
    "Tavsiya etilgan vizualizatsiya",
    "Рекомендуемая визуализация",
  ],
  invalid: [
    "Check the highlighted configuration.",
    "Belgilangan sozlamalarni tekshiring.",
    "Проверьте выделенные настройки.",
  ],
  failed: ["Request failed", "So‘rov bajarilmadi", "Ошибка запроса"],
  configure: ["Edit query", "So‘rovni tahrirlash", "Изменить запрос"],
  hide: ["Collapse query", "So‘rovni yig‘ish", "Свернуть запрос"],
  ms: ["ms", "ms", "мс"],
} as const;
export function useQueryLocale() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language.startsWith("ru")
    ? "ru"
    : i18n.language.startsWith("en")
      ? "en"
      : "uz";
  return {
    t,
    locale,
    wordIndex: locale === "en" ? 0 : locale === "uz" ? 1 : 2,
  };
}
export function useLabels() {
  const { t, locale, wordIndex } = useQueryLocale();
  return {
    t,
    locale,
    l: (key: keyof typeof analyticalWords) => analyticalWords[key][wordIndex],
  };
}
