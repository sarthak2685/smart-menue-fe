"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const PILLARS = [
  {
    name: "For guests",
    desc: "Scan, browse in English or Hindi, order with portions, add-ons and notes, call for help, pay by UPI and rate the visit. No app to install.",
  },
  {
    name: "Tables and floor",
    desc: "Sections, waiters and live table status. Calls go to the section waiter, then the manager, then the owner, until someone accepts.",
  },
  {
    name: "Kitchen",
    desc: "One order becomes tickets for kitchen, tandoor, grill, bar and dessert, each on its own screen: new, preparing, ready.",
  },
  {
    name: "Billing and GST",
    desc: "CGST/SGST per dish, invoice numbers per financial year, GSTIN and FSSAI on the bill, split bills and a PDF for the guest.",
  },
  {
    name: "Offers, loyalty and reports",
    desc: "Loyalty rules, OTPs and win-back offers by SMS or WhatsApp, ratings after every visit, reports and an activity log.",
  },
];

const INTERVAL = 7000;

const REDUCE = "(prefers-reduced-motion: reduce)";
function subscribeReduce(onChange: () => void) {
  const mq = window.matchMedia(REDUCE);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

/** "One web app. Five places it runs your night." Tabs auto-advance every 7s; picking one restarts the timer. */
export function PlatformTour() {
  const [active, setActive] = useState(0);
  const [cycle, setCycle] = useState(0); // bumps on every pick, restarting timer and progress bar
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  // Autoplay is off by default for visitors who ask for reduced motion; the
  // pause/play button overrides either way.
  const reduce = useSyncExternalStore(subscribeReduce, () => window.matchMedia(REDUCE).matches, () => false);
  const [choice, setChoice] = useState<boolean | null>(null);
  const autoplay = choice ?? !reduce;

  useEffect(() => {
    if (!autoplay) return;
    const timer = setInterval(() => setActive((p) => (p + 1) % PILLARS.length), INTERVAL);
    return () => clearInterval(timer);
  }, [autoplay, cycle]);

  const pick = (i: number) => {
    setActive(i);
    setCycle((c) => c + 1);
  };

  const onKeyDown = (e: React.KeyboardEvent, i: number) => {
    const next =
      e.key === "ArrowDown" || e.key === "ArrowRight"
        ? (i + 1) % PILLARS.length
        : e.key === "ArrowUp" || e.key === "ArrowLeft"
          ? (i - 1 + PILLARS.length) % PILLARS.length
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? PILLARS.length - 1
              : -1;
    if (next < 0) return;
    e.preventDefault();
    pick(next);
    tabs.current[next]?.focus();
  };

  return (
    <section id="platform" className="mx-auto max-w-[1280px] px-8 pt-[130px] pb-[60px] max-[440px]:px-5">
      <div className="reveal max-w-[860px]">
        <div className="text-[13px] font-bold tracking-[.14em] text-(--accentText) uppercase">The platform</div>
        <h2 className="brico mt-3.5 text-[clamp(40px,5.4vw,72px)] leading-none font-extrabold tracking-[-0.04em]">
          One web app. <span className="it text-(--accentText)">Five places</span> it runs your night.
        </h2>
      </div>

      <div className="two mt-14 grid grid-cols-2 items-start gap-10">
        <div>
          <div role="tablist" aria-label="Platform areas" aria-orientation="vertical" className="flex flex-col gap-2.5">
            {PILLARS.map((p, i) => {
              const on = i === active;
              return (
                <button
                  key={p.name}
                  ref={(el) => {
                    tabs.current[i] = el;
                  }}
                  role="tab"
                  id={`tour-tab-${i}`}
                  aria-selected={on}
                  aria-controls="tour-panel"
                  tabIndex={on ? 0 : -1}
                  onClick={() => pick(i)}
                  onKeyDown={(e) => onKeyDown(e, i)}
                  className={`relative cursor-pointer overflow-hidden rounded-[22px] border px-6 py-[22px] text-left text-(--fg) ${
                    on ? "border-(--line) bg-(--surface)" : "border-transparent bg-transparent"
                  }`}
                >
                  <span className="flex items-center gap-4">
                    <span className={`brico text-[15px] font-extrabold ${on ? "text-(--accentText)" : "text-(--muted)"}`}>
                      0{i + 1}
                    </span>
                    <span className="brico text-[26px] leading-tight font-bold tracking-[-0.02em]">{p.name}</span>
                  </span>
                  {on && (
                    <>
                      <span className="mt-2.5 ml-[38px] block text-[16px] text-(--muted)">{p.desc}</span>
                      <span
                        key={`${active}-${cycle}`}
                        aria-hidden="true"
                        className={`absolute bottom-0 left-0 h-[3px] w-full bg-(--accent) ${autoplay ? "tour-progress" : ""}`}
                      />
                    </>
                  )}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => {
              setChoice(!autoplay);
              setCycle((c) => c + 1);
            }}
            aria-pressed={!autoplay}
            className="mt-3 ml-6 inline-flex min-h-11 cursor-pointer items-center gap-2 text-[14px] font-semibold text-(--muted) hover:text-(--fg)"
          >
            {autoplay ? (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M6 4h4v16H6zM14 4h4v16h-4z" />
              </svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M7 4v16l13-8z" />
              </svg>
            )}
            {autoplay ? "Pause tour" : "Play tour"}
          </button>
        </div>

        <div
          id="tour-panel"
          role="tabpanel"
          aria-labelledby={`tour-tab-${active}`}
          className="sticky top-[100px] flex min-h-[520px] flex-col rounded-[28px] border border-(--line) bg-(--surface2) p-7 max-[440px]:p-4"
        >
          <div aria-hidden="true" className="mb-[18px] flex gap-1.5">
            <span className="size-[11px] rounded-full bg-(--line)" />
            <span className="size-[11px] rounded-full bg-(--line)" />
            <span className="size-[11px] rounded-full bg-(--line)" />
          </div>
          <div key={active} className="up">
            {active === 0 && <GuestPanel />}
            {active === 1 && <FloorPanel />}
            {active === 2 && <KitchenPanel />}
            {active === 3 && <BillingPanel />}
            {active === 4 && <OwnerPanel />}
          </div>
        </div>
      </div>
    </section>
  );
}

const card = "rounded-[20px] border border-(--line) bg-(--surface)";

function DietMark({ kind }: { kind: "veg" | "egg" | "nonveg" }) {
  const c = kind === "veg" ? "#1F9D55" : kind === "egg" ? "#C98A00" : "#B23A2E";
  const label = kind === "veg" ? "Vegetarian" : kind === "egg" ? "Contains egg" : "Non-vegetarian";
  return (
    <span role="img" aria-label={label} className="mt-1 grid size-[13px] flex-none place-items-center rounded-[3px] border-[1.5px]" style={{ borderColor: c }}>
      {kind === "nonveg" ? (
        <span className="size-0 border-x-[3.5px] border-b-[6px] border-x-transparent" style={{ borderBottomColor: c }} />
      ) : (
        <span className="size-[5px] rounded-full" style={{ background: c }} />
      )}
    </span>
  );
}

const DISHES = [
  { kind: "veg", name: "Paneer Tikka", hi: "पनीर टिक्का", note: "Medium spice · Dairy", price: "₹320" },
  { kind: "nonveg", name: "Seekh Kebab", hi: "सीख कबाब", note: "Hot · Half / Full", price: "₹380" },
  { kind: "egg", name: "Egg Bhurji Pav", hi: "अंडा भुर्जी पाव", note: "Mild · Gluten", price: "₹180" },
] as const;

function GuestPanel() {
  return (
    <div className="flex flex-wrap gap-5">
      <div className={`${card} flex-[1_1_220px] p-5`}>
        <div className="text-[12px] text-(--muted)">Starters</div>
        <div className="mt-2.5 flex flex-col gap-3.5">
          {DISHES.map((d) => (
            <div key={d.name} className="flex gap-2.5">
              <DietMark kind={d.kind} />
              <div className="flex-1">
                <b>{d.name}</b>
                <div lang="hi" className="deva text-[13px] text-(--muted)">{d.hi}</div>
                <div className="text-[12px] text-(--muted)">{d.note}</div>
              </div>
              <b>{d.price}</b>
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-[1_1_180px] flex-col gap-3">
        <div className="rounded-[20px] bg-(--accent) p-[18px] text-[#14121C]">
          <div className="text-[12px] font-bold">Add-ons</div>
          <div className="brico mt-1.5 text-[20px] font-bold">Extra mint chutney</div>
          <div className="text-[13px]">Note: less oil, please</div>
        </div>
        <div className={`${card} p-[18px]`}>
          <div className="text-[12px] text-(--muted)">After the meal</div>
          <div className="mt-1.5 text-[22px] tracking-[4px] text-[#FF7A2F]" role="img" aria-label="Five-star rating">
            ★★★★★
          </div>
          <div className="text-[13px] text-(--muted)">Then a link to your Google review page</div>
        </div>
      </div>
    </div>
  );
}

const FLOOR = [
  ["T1", "Ordered", "#FF7A2F"],
  ["T2", "Seated", "#3B82F6"],
  ["T3", "Free", "var(--line)"],
  ["T4", "Food ready", "#2F9E63"],
  ["T5", "Free", "var(--line)"],
  ["T6", "Ordered", "#FF7A2F"],
  ["T7", "Calling", "#FF7A2F"],
  ["T8", "Bill asked", "#E0A100"],
] as const;

function FloorPanel() {
  return (
    <div>
      <div className="grid grid-cols-4 gap-2.5 max-[520px]:grid-cols-2">
        {FLOOR.map(([n, s, c]) => (
          <div key={n} className="rounded-[16px] border bg-(--surface) p-3.5" style={{ borderColor: c }}>
            <div className="flex justify-between">
              <b className="brico text-[20px]">{n}</b>
              <span aria-hidden="true" className="size-[9px] rounded-full" style={{ background: c }} />
            </div>
            <div className="mt-3.5 text-[12px] font-bold text-(--muted)">{s}</div>
          </div>
        ))}
      </div>
      <div className={`${card} mt-4 p-[18px]`}>
        <div className="text-[13px] text-(--muted)">T7 asked for water · no reply from the section waiter</div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center text-[14px] font-bold">
          <span className="rounded-[12px] bg-(--surface2) p-2.5 text-(--muted) line-through">Waiter</span>
          <span className="rounded-[12px] bg-(--accent) p-2.5 text-[#14121C]">Manager · now</span>
          <span className="rounded-[12px] border border-dashed border-(--line) p-2.5 text-(--muted)">Owner · next</span>
        </div>
      </div>
    </div>
  );
}

const KDS = [
  ["Kitchen", "Dal makhani", "Jeera rice", "Raita"],
  ["Tandoor", "3× Naan", "Paneer Tikka", "2× Roti"],
  ["Grill", "Seekh kebab", "Fish tikka", "Wings"],
  ["Bar", "Lassi", "Lemonade", "Cold coffee"],
  ["Dessert", "Kulfi", "Gulab jamun", "Rasmalai"],
];

function KitchenPanel() {
  const tk = "rounded-[10px] p-[9px] text-[11px]";
  return (
    <div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(90px,1fr))] gap-2.5">
        {KDS.map(([name, a, b, c]) => (
          <div key={name} className="flex flex-col gap-2 rounded-[18px] border border-(--line) bg-(--surface) px-2.5 py-3.5 sm:min-h-[300px]">
            <b className="text-[13px]">{name}</b>
            <div className={`${tk} border border-[#FF7A2F] bg-(--bg)`}>
              <b>New</b>
              <div className="text-(--muted)">{a}</div>
            </div>
            <div className={`${tk} border border-(--line) bg-(--bg)`}>
              <b>Preparing</b>
              <div className="text-(--muted)">{b}</div>
            </div>
            <div className={`${tk} border border-[#2F9E63] bg-(--okBg)`}>
              <b>Ready</b>
              <div className="text-(--muted)">{c}</div>
            </div>
          </div>
        ))}
      </div>
      <p className="mt-3.5 text-[14px] text-(--muted)">
        One order from T7 split into five station tickets. Chefs get a sold-out switch, and never see prices, bills or guest
        details.
      </p>
    </div>
  );
}

function Row({ l, r, className = "" }: { l: string; r: string; className?: string }) {
  return (
    <div className={`flex justify-between gap-3 ${className}`}>
      <span>{l}</span>
      <span>{r}</span>
    </div>
  );
}

const rule = "my-3 border-t border-dashed border-[#14121C]";

function BillingPanel() {
  return (
    <div className="mx-auto w-full max-w-[380px] -rotate-[1.5deg] rounded-[6px] bg-[#FFFDF8] p-6 font-mono text-[13px] text-[#14121C] shadow-[0_30px_60px_-30px_var(--shadow)]">
      <div className="text-center text-[15px] font-bold">SAFFRON HOUSE</div>
      <div className="text-center text-[11px]">GSTIN [YOUR GSTIN] · FSSAI [YOUR FSSAI]</div>
      <div className={rule} />
      <Row l="Invoice SM/26-27/0417" r="T7" />
      <div className={rule} />
      <Row l="2× Paneer Tikka" r="640.00" />
      <Row l="3× Butter naan" r="180.00" />
      <Row l="1× Dal makhani" r="340.00" />
      <div className={rule} />
      <Row l="CGST 2.5%" r="29.00" />
      <Row l="SGST 2.5%" r="29.00" />
      <Row l="TOTAL" r="₹1,218.00" className="mt-2 text-[16px] font-bold" />
      <div className="mt-3 text-center text-[11px]">Split 2 ways · Paid by UPI · PDF sent</div>
    </div>
  );
}

const WEEK = [
  ["Mon", 46],
  ["Tue", 52],
  ["Wed", 58],
  ["Thu", 64],
  ["Fri", 86],
  ["Sat", 100],
  ["Sun", 92],
] as const;

function OwnerPanel() {
  return (
    <div className="flex flex-col gap-3.5">
      <div className={`${card} p-5`}>
        <div className="flex justify-between text-[13px] text-(--muted)">
          <span>Sales this week</span>
          <span>Sample</span>
        </div>
        <div className="mt-3.5 flex h-[140px] items-end gap-2.5" role="img" aria-label="Sample weekly sales chart, highest on Saturday">
          {WEEK.map(([d, v], i) => (
            <div key={d} className="flex h-full flex-1 flex-col items-center gap-1.5">
              <div className="flex w-full flex-1 items-end">
                <div
                  className="w-full rounded-[8px_8px_3px_3px]"
                  style={{ height: `${v}%`, background: i === 5 ? "#FF7A2F" : "var(--line)" }}
                />
              </div>
              <span className="text-[11px] text-(--muted)">{d}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3.5 max-[440px]:grid-cols-1">
        <div className={`${card} p-[18px]`}>
          <div className="text-[12px] text-(--muted)">Win-back offer</div>
          <div className="mt-1.5 font-bold">“We miss you — 10% off this week”</div>
          <div className="text-[12px] text-(--muted)">By SMS or WhatsApp</div>
        </div>
        <div className={`${card} p-[18px]`}>
          <div className="text-[12px] text-(--muted)">Activity log</div>
          <div className="mt-1.5 font-bold">Price change · Paneer Tikka</div>
          <div className="text-[12px] text-(--muted)">By Manager · recorded</div>
        </div>
      </div>
    </div>
  );
}
