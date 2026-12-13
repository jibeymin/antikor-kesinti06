"use client";

import {
  createContext,
  useContext,
  useEffect,
  useSyncExternalStore,
  type ReactNode,
} from "react";

export type ThemeMode = "light" | "dark";

interface ThemeContextValue {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
}

const STORAGE_KEY = "antikor-kesinti-theme";
const THEME_EVENT = "antikor-kesinti-theme-change";

let fallbackTheme: ThemeMode = "dark";

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function getTheme(): ThemeMode {
  try {
    const savedTheme = localStorage.getItem(STORAGE_KEY);

    if (savedTheme === "light" || savedTheme === "dark") {
      return savedTheme;
    }
  } catch {
    return fallbackTheme;
  }

  return fallbackTheme;
}

function getServerTheme(): ThemeMode {
  return "dark";
}

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(THEME_EVENT, callback);

  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(THEME_EVENT, callback);
  };
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore(subscribe, getTheme, getServerTheme);

  useEffect(() => {
    if (theme === getTheme()) {
      document.documentElement.dataset.theme = theme;
    }
  }, [theme]);

  function setTheme(newTheme: ThemeMode) {
    fallbackTheme = newTheme;

    try {
      localStorage.setItem(STORAGE_KEY, newTheme);
    } catch {
      // Depolama kullanılamıyorsa tema oturum boyunca korunur.
    }

    document.documentElement.dataset.theme = newTheme;

    window.dispatchEvent(new Event(THEME_EVENT));
  }

  function toggleTheme() {
    setTheme(theme === "dark" ? "light" : "dark");
  }

  return (
    <ThemeContext.Provider
      value={{
        theme,
        setTheme,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error("useTheme, ThemeProvider içerisinde kullanılmalıdır.");
  }

  return context;
}
