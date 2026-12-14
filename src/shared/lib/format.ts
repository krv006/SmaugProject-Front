const date = new Intl.DateTimeFormat("ru-RU", {
  timeZone: "Asia/Tashkent",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

export function formatDate(value: Date) {
  return date.format(value);
}

export function formatNumber(value: number, digits = 2) {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
    .format(value)
    .replaceAll(",", " ")
    .replace(".", ",");
}

export function formatAnalyticalDate(value: string, time: boolean) {
  // A database DATE represents a calendar day, independent of timezone.
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (dateOnly) return [dateOnly[3], dateOnly[2], dateOnly[1]].join(".");
  // Backend timestamps with no offset are wall-clock values.
  const wallClock =
    /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}:\d{2})(?::\d{2}(?:\.\d+)?)?$/.exec(
      value,
    );
  if (wallClock)
    return (
      [wallClock[3], wallClock[2], wallClock[1]].join(".") +
      (time ? " " + wallClock[4] : "")
    );
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const timeZone = "Asia/Tashkent";
  const day = date.toLocaleDateString("ru-RU", { timeZone });
  return time
    ? day +
        " " +
        date.toLocaleTimeString("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
          timeZone,
        })
    : day;
}
