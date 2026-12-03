(() => {
  const storageKey = "m-sharing-theme";
  const root = document.documentElement;
  const themeButton = document.querySelector("[data-theme-toggle]");

  const preferredTheme = () => {
    const savedTheme = window.localStorage.getItem(storageKey);
    if (savedTheme === "dark" || savedTheme === "light") return savedTheme;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  };

  const applyTheme = (theme, persist = true) => {
    root.dataset.theme = theme;
    if (persist) window.localStorage.setItem(storageKey, theme);
    if (!themeButton) return;
    const isDark = theme === "dark";
    themeButton.setAttribute("aria-pressed", String(isDark));
    themeButton.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
    themeButton.title = isDark ? "Switch to light mode" : "Switch to dark mode";
  };

  applyTheme(preferredTheme(), false);
  themeButton?.addEventListener("click", () => {
    applyTheme(root.dataset.theme === "dark" ? "light" : "dark");
  });
})();
