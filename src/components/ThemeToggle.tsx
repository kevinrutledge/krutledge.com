"use client";

import { useEffect, useState } from "react";

type Theme = "light" | "dark";

const STORAGE_KEY = "krutledge-theme";
const DARK_MEDIA_QUERY = "(prefers-color-scheme: dark)";

function getSystemTheme(): Theme {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return "light";
  }
  return window.matchMedia(DARK_MEDIA_QUERY).matches ? "dark" : "light";
}

function readStoredOverride(): Theme | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === "dark" || saved === "light" ? saved : null;
  } catch {
    return null;
  }
}

function readActiveTheme(): Theme {
  if (typeof document === "undefined") {
    return "light";
  }
  const attr = document.documentElement.getAttribute("data-theme");
  if (attr === "dark" || attr === "light") {
    return attr;
  }
  return readStoredOverride() ?? getSystemTheme();
}

/**
 * Single click-anywhere Light/Dark toggle button with both Sun and Moon icons
 * visible inside the track and automatic OS-sync underneath:
 * - Initializes from prefers-color-scheme when no manual override is saved.
 * - Tracks live OS light/dark changes while unoverridden.
 * - Clears the localStorage override whenever toggled back to match the OS theme.
 */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    const current = readActiveTheme();
    setTheme(current);
    document.documentElement.setAttribute("data-theme", current);

    function handleThemeSync(): void {
      setTheme(readActiveTheme());
    }

    const mediaQuery =
      typeof window.matchMedia === "function" ? window.matchMedia(DARK_MEDIA_QUERY) : null;

    function handleSystemChange(event: MediaQueryListEvent): void {
      if (readStoredOverride() !== null) {
        return;
      }
      const next: Theme = event.matches ? "dark" : "light";
      setTheme(next);
      document.documentElement.setAttribute("data-theme", next);
      window.dispatchEvent(new CustomEvent("theme-change", { detail: next }));
    }

    window.addEventListener("theme-change", handleThemeSync);
    mediaQuery?.addEventListener("change", handleSystemChange);
    return () => {
      window.removeEventListener("theme-change", handleThemeSync);
      mediaQuery?.removeEventListener("change", handleSystemChange);
    };
  }, []);

  function handleToggle(): void {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    try {
      if (next === getSystemTheme()) {
        window.localStorage.removeItem(STORAGE_KEY);
      } else {
        window.localStorage.setItem(STORAGE_KEY, next);
      }
    } catch {
      // Ignore storage errors in restricted browsing modes.
    }
    window.dispatchEvent(new CustomEvent("theme-change", { detail: next }));
  }

  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label="Dark mode"
      aria-pressed={isDark}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className="relative inline-flex h-8 w-[60px] shrink-0 cursor-pointer items-center rounded-lg border border-[var(--border)] bg-[var(--control-track)] p-[3px] transition-colors hover:border-[var(--border-strong)]"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-[3px] left-[3px] h-[24px] w-[26px] rounded-[5px] bg-[var(--surface)] transition-transform duration-150"
        style={{
          boxShadow: "inset 0 0 0 1px var(--border-strong)",
          transform: isDark ? "translateX(26px)" : "translateX(0px)",
        }}
      />
      <span
        className="relative z-10 flex h-[24px] w-[26px] items-center justify-center transition-colors"
        style={{ color: isDark ? "var(--ink-muted)" : "var(--ink)" }}
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="8" cy="8" r="3" />
          <path d="M8 1.5v1.3M8 13.2v1.3M1.5 8h1.3M13.2 8h1.3M3.4 3.4l.9.9M11.7 11.7l.9.9M12.6 3.4l-.9.9M4.3 11.7l-.9.9" />
        </svg>
      </span>
      <span
        className="relative z-10 flex h-[24px] w-[26px] items-center justify-center transition-colors"
        style={{ color: isDark ? "var(--ink)" : "var(--ink-muted)" }}
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M13.2 10.1A5.5 5.5 0 0 1 5.9 2.8a5.6 5.6 0 1 0 7.3 7.3Z" />
        </svg>
      </span>
    </button>
  );
}
