"use client";

import { useSyncExternalStore } from "react";
import { THEME_KEY } from "./theme-script";

/*
 * Light/dark theme shared by the landing page and the demo dashboard.
 *
 * The choice lives in localStorage and is mirrored to <html data-theme>.
 * With no saved choice the attribute is absent and each page falls back to
 * its own default in CSS (landing: light, dashboard: dark).
 */
export type Theme = "light" | "dark";

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

/** Returns the saved theme, or `fallback` when the visitor hasn't chosen one. */
export function useTheme(fallback: Theme) {
  const saved = useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset.theme,
    () => undefined,
  );
  const theme: Theme = saved === "light" || saved === "dark" ? saved : fallback;
  const toggle = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Private mode or storage disabled: the switch still works for this visit.
    }
  };
  return { theme, toggle };
}

/** Sun in dark mode, moon in light mode, matching the design. */
export function ThemeIcon({ theme }: { theme: Theme }) {
  return theme === "dark" ? (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4" />
    </svg>
  ) : (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </svg>
  );
}
