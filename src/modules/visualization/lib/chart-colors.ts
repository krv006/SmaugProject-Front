import { chartTheme } from "@/shared/lib/chart-theme";
import type { Settings } from "@/core/visualization";

export function chartColors(
  element: Element,
  settings: Settings["colors"],
  ids: string[],
  theme: "light" | "dark",
) {
  const { defaults, categorical, sequential } = chartTheme(element);
  const palette =
    settings.palette === "sequential"
      ? theme === "dark"
        ? sequential
        : [...sequential].reverse()
      : theme === "dark"
        ? [
            getComputedStyle(element).getPropertyValue("--primary").trim(),
            ...categorical.slice(1),
          ]
        : categorical;
  const indexed = new Map([...ids].sort().map((id, index) => [id, index]));
  return {
    defaults,
    palette,
    color: (id: string) =>
      settings.overrides[id] ??
      palette[(indexed.get(id) ?? 0) % palette.length],
  };
}
