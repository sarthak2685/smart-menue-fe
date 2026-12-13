"use client";

import Link from "next/link";
import { BrandMark } from "@/components/brand";
import { ThemeIcon, useTheme } from "@/components/theme/theme";

/** Top bar for /login and /signup: logo, back to the site, theme toggle. */
export function AuthTopBar() {
  const { theme, toggle } = useTheme("light");
  return (
    <div className="flex items-center gap-3">
      <Link href="/" className="brico mr-auto flex items-center gap-2.5 text-[20px] font-extrabold tracking-[-0.02em]">
        <BrandMark size={32} />
        <span>
          Smart Menu<span className="text-[#FF7A2F]">.</span>
        </span>
      </Link>
      <Link href="/" className="inline-flex min-h-11 items-center px-1 text-[14px] font-semibold text-(--muted) hover:text-(--fg)">
        Back to site
      </Link>
      <button
        type="button"
        onClick={toggle}
        aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        className="btn grid size-[42px] cursor-pointer place-items-center rounded-full border border-(--line) bg-(--surface) text-(--fg)"
      >
        <ThemeIcon theme={theme} />
      </button>
    </div>
  );
}
