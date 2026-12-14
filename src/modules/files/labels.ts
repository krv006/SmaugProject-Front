import { useTranslation } from "react-i18next";

const messages = {
  importedRows: [
    "Imported rows · {{count}}",
    "Import qilingan qatorlar · {{count}}",
    "Импортировано строк · {{count}}",
  ],
  title: [
    "Files & Spreadsheet Imports",
    "Fayllar va jadval importi",
    "Файлы и импорт таблиц",
  ],
  desc: [
    "Upload spreadsheets to create analytical tables.",
    "Tahliliy jadvallar yaratish uchun fayl yuklang.",
    "Загрузите файлы для создания аналитических таблиц.",
  ],
  upload: ["Upload File", "Fayl yuklash", "Загрузить файл"],
  inspect: ["Inspect", "Tekshirish", "Проверка"],
  configure: ["Configure", "Sozlash", "Настройка"],
  review: ["Review", "Ko‘rib chiqish", "Проверка настроек"],
  start: ["Start import", "Importni boshlash", "Начать импорт"],
  back: ["Back", "Orqaga", "Назад"],
  next: ["Next", "Keyingi", "Далее"],
  name: ["File name", "Fayl nomi", "Имя файла"],
  format: ["Format", "Format", "Формат"],
  status: ["Status", "Holat", "Статус"],
  size: ["Size", "Hajm", "Размер"],
  owner: ["Owner ID", "Egasi ID si", "ID владельца"],
  created: ["Uploaded", "Yuklangan", "Загружено"],
  updated: ["Updated", "Yangilangan", "Обновлено"],
  table: ["Table", "Jadval", "Таблица"],
  rows: ["Rows", "Qatorlar", "Строки"],
  columns: ["Columns", "Ustunlar", "Столбцы"],
  details: ["Details", "Tafsilotlar", "Подробности"],
  search: ["Search files", "Fayllarni qidirish", "Поиск файлов"],
  all: ["All", "Hammasi", "Все"],
  empty: [
    "No spreadsheets uploaded yet",
    "Hali fayl yuklanmagan",
    "Файлы ещё не загружены",
  ],
  noMatch: [
    "No matching files",
    "Mos fayllar topilmadi",
    "Нет подходящих файлов",
  ],
  clear: ["Clear filters", "Filtrlarni tozalash", "Сбросить фильтры"],
  uploaded: ["Uploaded", "Yuklangan", "Загружен"],
  importing: ["Importing", "Import qilinmoqda", "Импортируется"],
  ready: ["Ready", "Tayyor", "Готов"],
  failed: ["Failed", "Xato", "Ошибка"],
  queued: ["Queued", "Navbatda", "В очереди"],
  running: ["Running", "Jarayonda", "Выполняется"],
  success: ["Succeeded", "Muvaffaqiyatli", "Завершено"],
  drop: [
    "Drop a spreadsheet here",
    "Jadval faylini shu yerga tashlang",
    "Перетащите файл сюда",
  ],
  choose: ["Choose file", "Fayl tanlash", "Выбрать файл"],
  chooseOther: [
    "Choose another file",
    "Boshqa fayl tanlash",
    "Выбрать другой файл",
  ],
  formats: [
    "CSV, TSV, XLSX or XLS",
    "CSV, TSV, XLSX yoki XLS",
    "CSV, TSV, XLSX или XLS",
  ],
  limit: [
    "Maximum size: {{size}} MiB",
    "Maksimal hajm: {{size}} MiB",
    "Максимальный размер: {{size}} МиБ",
  ],
  extension: [
    "Choose a supported file format.",
    "Mos formatdagi faylni tanlang.",
    "Выберите поддерживаемый формат.",
  ],
  tooLarge: [
    "The file exceeds the upload limit.",
    "Fayl yuklash chegarasidan katta.",
    "Файл превышает допустимый размер.",
  ],
  emptyFile: ["The file is empty.", "Fayl bo‘sh.", "Файл пуст."],
  wrongType: [
    "Choose a file in the original format.",
    "Asl fayl formatiga mos faylni tanlang.",
    "Выберите файл исходного формата.",
  ],
  sending: ["Uploading…", "Yuklanmoqda…", "Загрузка…"],
  verifying: [
    "Server is validating the file…",
    "Server faylni tekshirmoqda…",
    "Сервер проверяет файл…",
  ],
  fileError: [
    "The server could not read the spreadsheet. Check the file format and inspection settings.",
    "Server faylni o‘qiy olmadi. Format va tekshirish sozlamalarini tekshiring.",
    "Сервер не смог прочитать файл. Проверьте формат и настройки.",
  ],
  conflict: [
    "Refresh the file status before trying again. Another operation may already be processing it.",
    "Qayta urinishdan oldin holatni yangilang. Faylga boshqa amal bajarilayotgan bo‘lishi mumkin.",
    "Обновите статус перед повтором. Возможно, файл уже обрабатывается.",
  ],
  invalid: [
    "Check the import configuration.",
    "Import sozlamalarini tekshiring.",
    "Проверьте настройки импорта.",
  ],
  unavailable: [
    "This file is unavailable or access is restricted.",
    "Fayl mavjud emas yoki kirish cheklangan.",
    "Файл недоступен или доступ ограничен.",
  ],
  failure: [
    "The operation failed.",
    "Amal bajarilmadi.",
    "Операция завершилась ошибкой.",
  ],
  request: ["Request ID", "So‘rov ID si", "ID запроса"],
  advance: [
    "Inspection settings",
    "Tekshirish sozlamalari",
    "Настройки проверки",
  ],
  header: [
    "Header row (0 = no header)",
    "Sarlavha qatori (0 = sarlavhasiz)",
    "Строка заголовка (0 = без заголовка)",
  ],
  skip: ["Skip rows", "Tashlab ketiladigan qatorlar", "Пропустить строк"],
  delimiter: ["Delimiter", "Ajratgich", "Разделитель"],
  encoding: ["Encoding", "Kodlash", "Кодировка"],
  auto: ["Automatic", "Avtomatik", "Авто"],
  tab: ["Tab", "Tabulyatsiya", "Табуляция"],
  apply: [
    "Apply and inspect",
    "Qo‘llash va tekshirish",
    "Применить и проверить",
  ],
  sheet: ["Sheet", "Varaq", "Лист"],
  sheets: ["Workbook sheets", "Ish kitobidagi varaqlar", "Листы книги"],
  selected: [
    "{{count}} selected",
    "{{count}} ta tanlangan",
    "Выбрано: {{count}}",
  ],
  sheetLimit: [
    "Select between 1 and 50 sheets.",
    "1 dan 50 tagacha varaqni tanlang.",
    "Выберите от 1 до 50 листов.",
  ],
  emptySheet: [
    "No rows or columns available for these settings.",
    "Bu sozlamalarda qator yoki ustun topilmadi.",
    "С этими настройками нет строк или столбцов.",
  ],
  preview: ["Inspection sample", "Tekshirish namunasi", "Предпросмотр"],
  sample: [
    "Sample rows · {{count}} / 100 maximum",
    "Namuna qatorlari · {{count}} / 100 gacha",
    "Строки образца · {{count}} / 100 максимум",
  ],
  tableName: ["Target table name", "Jadval nomi", "Имя целевой таблицы"],
  serverName: ["Automatic name", "Avtomatik nom", "Автоматическое имя"],
  manual: [
    "Configure columns manually",
    "Ustunlarni qo‘lda sozlash",
    "Настроить столбцы вручную",
  ],
  original: ["Original column", "Asl ustun", "Исходный столбец"],
  target: ["Target column", "Yakuniy ustun", "Целевой столбец"],
  type: ["Type", "Tur", "Тип"],
  inferred: ["Inferred type", "Aniqlangan tur", "Определённый тип"],
  dateFormat: ["Date format", "Sana formati", "Формат даты"],
  include: ["Include", "Qo‘shish", "Включить"],
  number: ["Number", "Son", "Число"],
  text: ["Text", "Matn", "Текст"],
  date: ["Date", "Sana", "Дата"],
  datetime: ["Date and time", "Sana va vaqt", "Дата и время"],
  boolean: ["Boolean", "Mantiqiy", "Логический"],
  validName: [
    "Use lowercase letters, digits and single underscores (up to 63 characters).",
    "Kichik harf, raqam va bitta pastki chiziq ishlating (63 belgigacha).",
    "Используйте строчные буквы, цифры и одиночные подчёркивания (до 63 знаков).",
  ],
  duplicate: [
    "Names must be unique.",
    "Nomlar takrorlanmasligi kerak.",
    "Имена должны быть уникальны.",
  ],
  included: [
    "Keep at least one column.",
    "Kamida bitta ustunni qoldiring.",
    "Оставьте хотя бы один столбец.",
  ],
  reinspect: [
    "Inspect this sheet before continuing.",
    "Davom etishdan oldin varaqni tekshiring.",
    "Проверьте этот лист перед продолжением.",
  ],
  changed: [
    "The source columns changed. Review the mapping before importing.",
    "Asl ustunlar o‘zgardi. Importdan oldin moslikni tekshiring.",
    "Исходные столбцы изменились. Проверьте сопоставление перед импортом.",
  ],
  reset: [
    "Use newly inferred columns",
    "Yangi aniqlangan ustunlarni olish",
    "Использовать новые столбцы",
  ],
  operations: ["Actions", "Amallar", "Действия"],
  explore: [
    "Open in Data Explorer",
    "Data Explorer’da ochish",
    "Открыть в обозревателе",
  ],
  question: [
    "Create Visual Question",
    "Vizual savol yaratish",
    "Создать визуальный вопрос",
  ],
  replace: ["Replace file", "Faylni almashtirish", "Заменить файл"],
  append: ["Append data", "Qator qo‘shish", "Добавить строки"],
  replaceHelp: [
    "The new file replaces the table rows using the saved configuration.",
    "Yangi fayl saqlangan sozlama asosida jadval qatorlarini almashtiradi.",
    "Новый файл заменит строки таблицы с сохранёнными настройками.",
  ],
  appendHelp: [
    "New rows are added using the saved configuration. Duplicate rows can be added.",
    "Yangi qatorlar saqlangan sozlama bilan qo‘shiladi. Takroriy qatorlar ham qo‘shilishi mumkin.",
    "Строки добавятся с сохранёнными настройками. Возможны дубликаты.",
  ],
  delete: ["Delete file", "Faylni o‘chirish", "Удалить файл"],
  deleteHelp: [
    "The uploaded file and its imported table will be deleted. Dependent questions or dashboards may stop working.",
    "Yuklangan fayl va import jadvali o‘chiriladi. Bog‘langan savol yoki dashboard ishlamay qolishi mumkin.",
    "Файл и импортированная таблица будут удалены. Зависимые вопросы и дашборды могут перестать работать.",
  ],
  warnings: [
    "Import warnings",
    "Import ogohlantirishlari",
    "Предупреждения импорта",
  ],
  values_not_parsed: [
    "Values not parsed",
    "O‘qilmagan qiymatlar",
    "Нераспознанные значения",
  ],
  empty_columns_dropped: [
    "Empty columns dropped",
    "Chiqarilgan bo‘sh ustunlar",
    "Удалённые пустые столбцы",
  ],
  extra_cells_ignored: [
    "Rows with extra cells ignored",
    "Ortiqcha kataklari tashlangan qatorlar",
    "Строки с пропущенными лишними ячейками",
  ],
  mismatch: [
    "Columns do not match",
    "Ustunlar mos kelmadi",
    "Столбцы не совпадают",
  ],
  missing: [
    "Missing columns",
    "Yetishmayotgan ustunlar",
    "Отсутствующие столбцы",
  ],
  extra: ["Extra columns", "Ortiqcha ustunlar", "Лишние столбцы"],
  processing: [
    "Importing analytical tables",
    "Tahliliy jadvallar import qilinmoqda",
    "Импорт аналитических таблиц",
  ],
  complete: ["Import completed", "Import yakunlandi", "Импорт завершён"],
  partial: [
    "Import partially completed",
    "Import qisman yakunlandi",
    "Импорт завершён частично",
  ],
  importFailed: ["Import failed", "Import amalga oshmadi", "Ошибка импорта"],
  background: [
    "Continue in background",
    "Orqa fonda davom ettirish",
    "Продолжить в фоне",
  ],
  return: ["Return to Files", "Fayllarga qaytish", "Вернуться к файлам"],
  adjust: ["Adjust configuration", "Sozlamani tuzatish", "Изменить настройки"],
  another: [
    "Import another file",
    "Yana fayl import qilish",
    "Импортировать другой файл",
  ],
  unsaved: [
    "Discard unsaved import configuration?",
    "Saqlanmagan import sozlamalari bekor qilinsinmi?",
    "Отменить несохранённые настройки импорта?",
  ],
  discard: [
    "Discard changes",
    "O‘zgarishlarni bekor qilish",
    "Отменить изменения",
  ],
  noConfig: [
    "No saved configuration",
    "Saqlangan sozlama yo‘q",
    "Нет сохранённых настроек",
  ],
  null: ["NULL", "NULL", "NULL"],
  true: ["True", "Rost", "Истина"],
  false: ["False", "Yolg‘on", "Ложь"],
  blank: ["Empty string", "Bo‘sh satr", "Пустая строка"],
  cancel: ["Cancel", "Bekor qilish", "Отмена"],
  retry: ["Retry", "Qayta urinish", "Повторить"],
} as const;

export type Word = keyof typeof messages;
export function useFileLabels() {
  const { t, i18n } = useTranslation();
  const locale =
    i18n.resolvedLanguage === "ru"
      ? "ru"
      : i18n.resolvedLanguage === "en"
        ? "en"
        : "uz";
  const index = locale === "ru" ? 2 : locale === "en" ? 0 : 1;
  return {
    t,
    locale,
    l: (key: Word, values?: Record<string, string | number>) =>
      messages[key][index].replace(/{{(\w+)}}/g, (_, name: string) =>
        String(values?.[name] ?? ""),
      ),
  };
}
