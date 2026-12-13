"use client";

import { useEffect } from "react";

/**
 * Scroll-reveal fallback. Browsers with CSS scroll-driven animations
 * (`animation-timeline: view()`) animate `.reveal` in pure CSS; for the rest
 * this marks the page `.io-reveal` and adds `.in` to each `.reveal` as it
 * scrolls into view. Does nothing under reduced motion. Renders nothing.
 */
export function RevealObserver() {
  useEffect(() => {
    if (CSS.supports("animation-timeline: view()")) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.querySelector(".sm-landing");
    if (!root) return;
    root.classList.add("io-reveal");
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    root.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
    return () => {
      observer.disconnect();
      root.classList.remove("io-reveal");
    };
  }, []);
  return null;
}
