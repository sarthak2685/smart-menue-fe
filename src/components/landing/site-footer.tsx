import Link from "next/link";
import { BrandMark } from "@/components/brand";

const SOCIAL = [
  { label: "Smart Menu on X", d: ["M4 4l11.7 16H20L8.3 4H4z", "M4 20l6.8-7.3M20 4l-6.6 7"] },
  { label: "Smart Menu on Instagram", rect: { x: 3, y: 3, w: 18, h: 18, rx: 5 }, d: ["M17.5 6.5h.01"], circle: true },
  { label: "Smart Menu on LinkedIn", rect: { x: 3, y: 3, w: 18, h: 18, rx: 3 }, d: ["M8 11v5M8 8v.01M12 16v-5M16 16v-3a2 2 0 0 0-4 0"] },
  { label: "Smart Menu on YouTube", rect: { x: 2, y: 5, w: 20, h: 14, rx: 4 }, d: ["m10 9 5 3-5 3z"] },
];

// Social links stay href="#" until real profiles exist (DESIGN-BRIEF §7).
const COLUMNS: { title: string; links: [string, string][] }[] = [
  {
    title: "Platform",
    links: [
      ["Guest menu", "#platform"],
      ["Floor and calls", "#platform"],
      ["Kitchen display", "#platform"],
      ["Billing and GST", "#billing"],
      ["Offers and loyalty", "#platform"],
      ["Reports", "#platform"],
    ],
  },
  { title: "For your team", links: [["Owners", "#team"], ["Managers", "#team"], ["Waiters", "#team"], ["Chefs", "#team"]] },
  { title: "Service styles", links: [["Guest ordering", "#how"], ["Waiter ordering", "#how"], ["Mixed sections", "#how"]] },
  {
    title: "How it works",
    links: [["Scan and order", "#how"], ["Kitchen tickets", "#how"], ["Call escalation", "#platform"], ["UPI payments", "#billing"]],
  },
  {
    title: "Get started",
    links: [["Create your outlet", "#cta"], ["Add menu and tables", "#cta"], ["Invite your team", "#cta"], ["Book a demo", "#cta"]],
  },
  { title: "Help", links: [["FAQ", "#faq"], ["Security", "#faq"], ["Good to know", "#faq"], ["Talk to us", "#cta"]] },
  { title: "Account", links: [["Sign in", "/login"], ["Staff dashboard", "/app"]] },
];

export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden border-t border-(--line)">
      <div className="mx-auto max-w-[1280px] px-8 pt-16 max-[440px]:px-5">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <a href="#top" className="brico flex items-center gap-3 text-[30px] font-extrabold tracking-[-0.03em]">
            <BrandMark size={40} />
            <span>
              Smart Menu<span className="text-[#FF7A2F]">.</span>
            </span>
          </a>
          <div className="flex gap-2.5">
            {SOCIAL.map((s) => (
              <a
                key={s.label}
                href="#"
                aria-label={s.label}
                className="btn grid size-12 place-items-center rounded-[14px] border border-(--line) bg-(--surface)"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {s.rect && <rect x={s.rect.x} y={s.rect.y} width={s.rect.w} height={s.rect.h} rx={s.rect.rx} />}
                  {s.circle && <circle cx="12" cy="12" r="4" />}
                  {s.d.map((d) => (
                    <path key={d} d={d} />
                  ))}
                </svg>
              </a>
            ))}
          </div>
        </div>

        <nav aria-label="Footer" className="mt-12 grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-x-7 gap-y-9 text-[15px] text-(--muted)">
          {COLUMNS.map((col) => (
            <div key={col.title} className="flex flex-col gap-3.5">
              <h2 className="font-[family-name:var(--font-dm)] text-[16px] font-bold text-(--fg)">{col.title}</h2>
              <ul className="flex flex-col gap-3.5">
                {col.links.map(([label, href]) => (
                  <li key={label}>
                    {href.startsWith("/") ? (
                      <Link className="flink" href={href}>
                        {label}
                      </Link>
                    ) : (
                      <a className="flink" href={href}>
                        {label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="mt-[52px] flex flex-wrap justify-between gap-3 border-t border-(--line) py-6 text-[14px] text-(--muted)">
          <span>© [YEAR] Smart Menu. All rights reserved.</span>
          <span>
            Made with <span className="text-[#E85D9C]">♥</span> for restaurants across India
          </span>
        </div>
      </div>
      <div aria-hidden="true" className="mt-2 flex h-[13.2vw] justify-center overflow-hidden">
        <div className="stripe brico text-[18vw] leading-[.82] font-extrabold tracking-[-0.05em] whitespace-nowrap">Smart Menu</div>
      </div>
    </footer>
  );
}
