import { getStoredTheme, saveStoredTheme } from "./storage.js";

function applyTheme(theme) {
  const root = document.documentElement;
  if (theme === "dark") {
    root.setAttribute("data-theme", "dark");
  } else {
    root.removeAttribute("data-theme");
  }

  const toggleBtn = document.querySelector("[data-theme-toggle]");
  if (toggleBtn) {
    const isDark = theme === "dark";
    toggleBtn.setAttribute("aria-pressed", String(isDark));
    const iconEl = toggleBtn.querySelector(".theme-toggle__icon");
    const labelEl = toggleBtn.querySelector(".theme-toggle__label");
    if (iconEl) {
      iconEl.textContent = isDark ? "☀" : "☾";
    }
    if (labelEl) {
      labelEl.textContent = isDark ? "Светлая тема" : "Тёмная тема";
    }
  }

  document.dispatchEvent(new CustomEvent("themechange", { detail: { theme } }));
}

export function initTheme() {
  const saved = getStoredTheme();
  const prefersDark =
    window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  const initial = saved || (prefersDark ? "dark" : "light");
  applyTheme(initial);

  const toggleBtn = document.querySelector("[data-theme-toggle]");
  if (!toggleBtn) {
    return;
  }

  toggleBtn.addEventListener("click", () => {
    const isCurrentlyDark = document.documentElement.getAttribute("data-theme") === "dark";
    const next = isCurrentlyDark ? "light" : "dark";
    saveStoredTheme(next);
    applyTheme(next);
  });
}
