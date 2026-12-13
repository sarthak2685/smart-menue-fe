"use client";

import Link from "next/link";
import { useAuth } from "@/components/auth/auth-provider";
import { BrandMark } from "@/components/brand";
import { ThemeIcon, useTheme } from "@/components/theme/theme";
import { homeFor } from "@/lib/permissions";

const LINKS = [
  { href: "#platform", label: "Platform" },
  { href: "#how", label: "How it works" },
  { href: "#billing", label: "GST billing" },
  { href: "#team", label: "For your team" },
  { href: "#faq", label: "FAQ" },
];

/** Floating, blurred pill nav. Section links hide below 1000px (.hide-md). */
export function PillNav() {
  const { theme, toggle } = useTheme("light");
  const { status, role } = useAuth();
  const signedIn = status === "authenticated";
  return (
    <header className="sticky top-[14px] z-40 mt-[14px] h-[72px] px-5">
      <div className="nav-pill mx-auto flex max-w-[1240px] items-center gap-10 rounded-full border border-(--line) bg-(--navBg) py-2.5 pr-3 pl-[26px] shadow-[0_20px_50px_-30px_var(--shadow)] backdrop-blur-[18px]">
        <a href="#top" className="brico flex items-center gap-2.5 text-[21px] font-extrabold tracking-[-0.02em]">
          <BrandMark />
          <span className="nav-word">Smart Menu</span>
        </a>
        <nav aria-label="Main" className="hide-md flex gap-[30px] text-[15px] font-medium text-(--muted)">
          {LINKS.map((link) => (
            <a key={link.href} href={link.href} className="flink">
              {link.label}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggle}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="btn grid size-11 cursor-pointer place-items-center rounded-full border border-(--line) bg-(--surface) text-(--fg)"
          >
            <ThemeIcon theme={theme} />
          </button>
          <a href="#cta" className="btn hide-md rounded-full border border-(--line) px-[18px] py-[11px] text-[15px] font-semibold">
            Talk to us
          </a>
          {/* Staff sign-in. Once signed in it opens the right home for the role. */}
          <Link
            href={signedIn ? homeFor(role) : "/login"}
            className="btn nav-btn inline-flex items-center gap-2 rounded-full border border-(--line) bg-(--surface) px-[18px] py-[11px] text-[15px] font-semibold whitespace-nowrap"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="nav-icon">
              <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3" />
            </svg>
            {signedIn ? (
              <>
                <span className="nav-long">Open dashboard</span>
                <span className="nav-short">Dashboard</span>
              </>
            ) : (
              "Log in"
            )}
          </Link>
          <a href="#cta" className="btn nav-btn rounded-full bg-(--accent) px-5 py-[11px] text-[15px] font-bold whitespace-nowrap text-[#14121C]">
            Book a demo
          </a>
        </div>
      </div>
    </header>
  );
}
