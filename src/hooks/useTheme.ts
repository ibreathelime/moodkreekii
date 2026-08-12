import { useCallback, useEffect, useState } from "react";

export type Theme = "light" | "dark";

export type AccentId = "sand" | "rose" | "forest" | "ocean" | "violet" | "ink";

export const ACCENTS: { id: AccentId; label: string; swatch: string }[] = [
  { id: "sand", label: "Warm sand", swatch: "oklch(0.62 0.06 68)" },
  { id: "rose", label: "Dusty rose", swatch: "oklch(0.62 0.13 15)" },
  { id: "forest", label: "Deep forest", swatch: "oklch(0.52 0.09 155)" },
  { id: "ocean", label: "Ocean", swatch: "oklch(0.55 0.1 230)" },
  { id: "violet", label: "Violet", swatch: "oklch(0.55 0.14 295)" },
  { id: "ink", label: "Ink", swatch: "oklch(0.35 0.01 250)" },
];

const KEY = "moodkreek-theme";
const ACCENT_KEY = "moodkreek-accent";

function systemTheme(): Theme {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function stored(): Theme | null {
  if (typeof window === "undefined") return null;
  const value = window.localStorage.getItem(KEY);
  return value === "dark" || value === "light" ? value : null;
}

function storedAccent(): AccentId | null {
  if (typeof window === "undefined") return null;
  const value = window.localStorage.getItem(ACCENT_KEY) as AccentId | null;
  return value && ACCENTS.some((a) => a.id === value) ? value : null;
}

function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  document.documentElement.style.colorScheme = theme;
}

function applyAccent(accent: AccentId) {
  document.documentElement.dataset.accent = accent;
}

/** Persisted light/dark theme + accent palette, defaulting to the OS preference. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>("light");
  const [accent, setAccent] = useState<AccentId>("sand");

  useEffect(() => {
    const initial = stored() ?? systemTheme();
    setTheme(initial);
    applyTheme(initial);
    const initialAccent = storedAccent() ?? "sand";
    setAccent(initialAccent);
    applyAccent(initialAccent);
  }, []);

  const update = useCallback((next: Theme) => {
    setTheme(next);
    applyTheme(next);
    window.localStorage.setItem(KEY, next);
  }, []);

  const updateAccent = useCallback((next: AccentId) => {
    setAccent(next);
    applyAccent(next);
    window.localStorage.setItem(ACCENT_KEY, next);
  }, []);

  const toggle = useCallback(() => {
    update(document.documentElement.classList.contains("dark") ? "light" : "dark");
  }, [update]);

  return { theme, setTheme: update, toggle, accent, setAccent: updateAccent };
}
