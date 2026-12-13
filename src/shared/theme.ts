import { useSyncExternalStore } from "react";

export type Theme = "system" | "light" | "dark";

function subscribe(listener: () => void) {
  window.addEventListener("smaug-theme-change", listener);
  return () => window.removeEventListener("smaug-theme-change", listener);
}

export function setTheme(theme: Theme) {
  window.dispatchEvent(new CustomEvent("smaug-theme-set", { detail: theme }));
}

export function useTheme() {
  const root = document.documentElement;
  const preference = useSyncExternalStore(
    subscribe,
    () => (root.dataset.theme ?? "system") as Theme,
  );
  const resolved = useSyncExternalStore(subscribe, () =>
    root.classList.contains("dark") ? ("dark" as const) : ("light" as const),
  );
  return { preference, resolved };
}
