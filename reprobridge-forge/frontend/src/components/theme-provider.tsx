"use client";

// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — next-themes replacement shim for the Forge
// Custom UI bundle (Vite SPA, no Next.js runtime).
//
// Same surface the copied components expect:
//   - <ThemeProvider> wraps the app (main.tsx)
//   - useTheme() returns { theme, setTheme } where theme is a string
//
// Persistence: localStorage key "reprobridge-theme" (default "dark").
// The same class contract as next-themes attribute="class": toggles
// the `dark` class on <html>. index.html runs a pre-paint bootstrap
// script so the stored theme is applied before first paint.
// ═══════════════════════════════════════════════════════════════

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

const THEME_STORAGE_KEY = "reprobridge-theme";

interface ThemeContextValue {
  theme: string;
  setTheme: (theme: string) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "light",
  setTheme: () => {},
});

function readStoredTheme(): "light" | "dark" {
  if (typeof window === "undefined") return "light";
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return stored === "dark" ? "dark" : "light";
  } catch {
    // Storage unavailable (private mode / sandbox) — stay on default.
    return "light";
  }
}

function applyThemeClass(theme: "light" | "dark"): void {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", theme === "dark");
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<"light" | "dark">(readStoredTheme);

  useEffect(() => {
    applyThemeClass(theme);
  }, [theme]);

  const setTheme = useCallback((next: string) => {
    const resolved: "light" | "dark" = next === "light" ? "light" : "dark";
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, resolved);
    } catch {
      // Persisting is best-effort; in-memory state still updates.
    }
    setThemeState(resolved);
  }, []);

  const value = useMemo(() => ({ theme, setTheme }), [theme, setTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
