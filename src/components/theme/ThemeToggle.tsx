"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "./ThemeProvider";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Açık temaya geç" : "Koyu temaya geç"}
      title={isDark ? "Açık temaya geç" : "Koyu temaya geç"}
      className="
        inline-flex
        h-11
        w-11
        shrink-0
        items-center
        justify-center
        rounded-[12px]
        border
        border-[var(--border-subtle)]
        bg-[var(--bg-surface)]
        text-[var(--text-primary)]
        transition-all
        duration-200
        hover:bg-[var(--bg-surface-elevated)]
        hover:border-[var(--border-strong)]
        active:scale-95
        focus-visible:outline-none
        focus-visible:ring-2
        focus-visible:ring-[var(--btn-focus-ring)]
      "
    >
      {isDark ? (
        <Sun size={19} strokeWidth={1.8} />
      ) : (
        <Moon size={19} strokeWidth={1.8} />
      )}
    </button>
  );
}
