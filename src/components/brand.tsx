import clsx from "clsx";

/** Wordmark: a table-tent glyph (the QR stand on every table) + name. */
/** Saffron mark + wordmark (v2 design). Height comes from the className, e.g. h-7. */
export function Logo({ className, tone = "ink" }: { className?: string; tone?: "ink" | "light" }) {
  return (
    <span
      className={clsx("inline-flex items-center gap-2.5", tone === "light" ? "text-white" : "text-ink", className)}
      aria-label="Smart Menu"
    >
      <svg viewBox="0 0 32 32" className="h-full w-auto flex-none" aria-hidden>
        <rect width="32" height="32" rx="9" fill="#FF7A2F" />
        <rect x="7" y="7" width="7" height="7" rx="1.5" fill="none" stroke="#14121C" strokeWidth="2.2" />
        <rect x="18" y="7" width="7" height="7" rx="1.5" fill="none" stroke="#14121C" strokeWidth="2.2" />
        <rect x="7" y="18" width="7" height="7" rx="1.5" fill="none" stroke="#14121C" strokeWidth="2.2" />
        <circle cx="21.5" cy="21.5" r="3.6" fill="#14121C" />
      </svg>
      <span className="font-display text-[1.1em] font-extrabold tracking-[-0.02em]" aria-hidden>
        Smart Menu<span className="text-[#FF7A2F]">.</span>
      </span>
    </span>
  );
}

/** Indian food-safety style diet mark: square outline + dot/triangle. */
export function DietMark({ veg, className }: { veg: "veg" | "nonveg" | "egg"; className?: string }) {
  const color = veg === "veg" ? "#2f7a61" : veg === "egg" ? "#c99300" : "#9c2a17";
  const label = veg === "veg" ? "Vegetarian" : veg === "egg" ? "Contains egg" : "Non-vegetarian";
  return (
    <svg viewBox="0 0 14 14" className={clsx("size-3.5 shrink-0", className)} role="img" aria-label={label}>
      <rect x="0.75" y="0.75" width="12.5" height="12.5" rx="2" fill="none" stroke={color} strokeWidth="1.5" />
      {veg === "nonveg" ? <path d="M7 3.5 10.5 10h-7z" fill={color} /> : <circle cx="7" cy="7" r="3" fill={color} />}
    </svg>
  );
}

/** Saffron QR-tile mark from the v2 designs (landing and demo dashboard). Decorative. */
export function BrandMark({ size = 34, ink = "#14121C" }: { size?: number; ink?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="flex-none">
      <rect width="32" height="32" rx="9" fill="#FF7A2F" />
      <rect x="7" y="7" width="7" height="7" rx="1.5" fill="none" stroke={ink} strokeWidth="2.2" />
      <rect x="18" y="7" width="7" height="7" rx="1.5" fill="none" stroke={ink} strokeWidth="2.2" />
      <rect x="7" y="18" width="7" height="7" rx="1.5" fill="none" stroke={ink} strokeWidth="2.2" />
      <circle cx="21.5" cy="21.5" r="3.6" fill={ink} />
    </svg>
  );
}
