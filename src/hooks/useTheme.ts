import { useCallback, useEffect, useState } from "react";

export type Theme = "light" | "dark";

const KEY = "moodcreek-theme";

function systemTheme(): Theme {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function stored(): Theme | null {
  if (typeof window === "undefined") return null;
  const value = window.localStorage.getItem(KEY);
  return value === "dark" || value === "light" ? value : null;
}

function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  document.documentElement.style.colorScheme = theme;
}

/** Persisted light/dark theme, defaulting to the OS preference. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    const initial = stored() ?? systemTheme();
    setTheme(initial);
    applyTheme(initial);
  }, []);

  const update = useCallback((next: Theme) => {
    setTheme(next);
    applyTheme(next);
    window.localStorage.setItem(KEY, next);
  }, []);

  const toggle = useCallback(() => {
    update(document.documentElement.classList.contains("dark") ? "light" : "dark");
  }, [update]);

  return { theme, setTheme: update, toggle };
}
