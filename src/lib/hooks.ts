"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

/**
 * Runs `onChange` during render when `value` changes (not on first render).
 * This is React's "adjust state when a prop changes" pattern: it resets form
 * state for a dialog when it opens without an extra effect pass.
 * `onChange` may only set state of the calling component.
 */
export function useOnChange<T>(value: T, onChange: (value: T, previous: T) => void) {
  const [previous, setPrevious] = useState(value);
  if (!Object.is(previous, value)) {
    setPrevious(value);
    onChange(value, previous);
  }
}

const noopSubscribe = () => () => {};

/** False during server render and hydration, true once on the client. */
export function useIsClient() {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

/** Live result of a CSS media query; `false` on the server. */
export function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (notify) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", notify);
      return () => list.removeEventListener("change", notify);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** Current time, refreshed every `intervalMs`. */
export function useNow(intervalMs = 15_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
}
