import { formatAnalyticalDate } from "@/shared/lib/format";
import type { Settings } from "../model/settings";

export function numberLocales(locale: string) {
  return locale.startsWith("uz") ? [locale, "ru-RU"] : [locale];
}

export function localizedNumber(
  locale: string,
  options: Intl.NumberFormatOptions,
) {
  const number = new Intl.NumberFormat(numberLocales(locale), options);
  if (!locale.startsWith("uz")) return (value: number) => number.format(value);
  // ICU versions differ on Uzbek separators. Apply the MVP display convention.
  return (value: number) =>
    number
      .formatToParts(value)
      .map((part) =>
        part.type === "group"
          ? "\u00a0"
          : part.type === "decimal"
            ? ","
            : part.value,
      )
      .join("");
}

export function formatter(locale: string, settings: Settings["format"]) {
  const number = localizedNumber(locale, {
    maximumFractionDigits: settings.decimals,
    minimumFractionDigits: settings.compact ? 0 : settings.decimals,
    notation: settings.compact ? "compact" : "standard",
    style: settings.style,
  });
  return (value: number) => settings.prefix + number(value) + settings.suffix;
}

export function dateLabel(
  value: string,
  time: boolean,
  locale: string,
  style: Settings["format"]["date"],
) {
  if (style === "iso") return value;
  const normalized = formatAnalyticalDate(value, time);
  const parts = /^(\d{2})\.(\d{2})\.(\d{4})(.*)$/.exec(normalized);
  if (!parts || style === "short") return normalized;
  const date = new Date(
    Date.UTC(Number(parts[3]), Number(parts[2]) - 1, Number(parts[1])),
  );
  return (
    date.toLocaleDateString(numberLocales(locale), {
      timeZone: "UTC",
      dateStyle: style,
    }) + parts[4]
  );
}
