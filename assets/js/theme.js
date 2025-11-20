(function () {
  const root = document.documentElement;
  const toggle = document.getElementById("theme-toggle");
  const navToggle = document.getElementById("nav-toggle");
  const nav = document.getElementById("primary-nav");
  const STORAGE_KEY = "pref-theme";

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    if (!toggle) return;
    const isDark = theme === "dark";
    toggle.setAttribute("aria-pressed", isDark ? "true" : "false");
    toggle.setAttribute(
      "aria-label",
      isDark ? "Switch to light theme" : "Switch to dark theme"
    );
  }

  function toggleTheme() {
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    localStorage.setItem(STORAGE_KEY, next);
    applyTheme(next);
  }

  function closeNav() {
    if (!nav || !navToggle) return;
    nav.classList.remove("open");
    navToggle.setAttribute("aria-expanded", "false");
    navToggle.setAttribute("aria-label", "Open menu");
  }

  function openNav() {
    nav.classList.add("open");
    navToggle.setAttribute("aria-expanded", "true");
    navToggle.setAttribute("aria-label", "Close menu");
  }

  document.addEventListener("DOMContentLoaded", function () {
    let stored = null;
    try {
      stored = localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      stored = null;
    }
    applyTheme(stored === "dark" ? "dark" : "light");

    if (toggle) {
      toggle.addEventListener("click", toggleTheme);
    }

    if (navToggle && nav) {
      navToggle.addEventListener("click", function () {
        if (nav.classList.contains("open")) closeNav();
        else openNav();
      });

      nav.querySelectorAll("a").forEach(function (link) {
        link.addEventListener("click", closeNav);
      });

      document.addEventListener("click", function (event) {
        if (!nav.classList.contains("open")) return;
        if (nav.contains(event.target) || navToggle.contains(event.target)) return;
        closeNav();
      });

      document.addEventListener("keydown", function (event) {
        if (event.key === "Escape") closeNav();
      });
    }
  });
})();
