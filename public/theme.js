/* global document, matchMedia, window, Event, localStorage */
// Blocking head script, shared by React and portals before the first paint.
(() => {
  const root = document.documentElement;
  const media = matchMedia("(prefers-color-scheme: dark)");
  const key = "smaug.theme";
  function apply(preference) {
    const mode =
      preference === "dark" || preference === "light" ? preference : "system";
    const dark = mode === "dark" || (mode === "system" && media.matches);
    root.dataset.theme = mode;
    root.classList.toggle("dark", dark);
    root.style.colorScheme = dark ? "dark" : "light";
    window.dispatchEvent(new Event("smaug-theme-change"));
  }
  let saved;
  try {
    saved = localStorage.getItem(key);
  } catch {
    /* Storage is optional. */
  }
  apply(saved);
  media.addEventListener("change", () => apply(root.dataset.theme));
  window.addEventListener("storage", (event) => {
    if (event.key === key || event.key === null) apply(event.newValue);
  });
  window.addEventListener("smaug-theme-set", (event) => {
    apply(event.detail);
    try {
      localStorage.setItem(key, root.dataset.theme);
    } catch {
      /* Keep this tab's selection. */
    }
  });
})();
